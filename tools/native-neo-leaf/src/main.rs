mod canonical_dense;
mod source_verify;
use wgpu::util::DeviceExt;
use sha2::{Digest,Sha256};
use std::sync::mpsc;
fn numbers(s:&str)->Vec<f64>{s.split_whitespace().map(|p|p.parse().unwrap()).collect()}
fn dense_cpu(x:&[f64],w:&[f64],b:&[f64],act:u32)->Vec<f64>{
    let n=x.len();let m=b.len();
    {let buf=unsafe{std::slice::from_raw_parts_mut(canonical_dense::buffer(),8192)};
    buf[..n].copy_from_slice(x);buf[n..n+n*m].copy_from_slice(w);buf[n+n*m..n+n*m+m].copy_from_slice(b);}
    assert_eq!(canonical_dense::dense(n,m,act),0);
    let buf=unsafe{std::slice::from_raw_parts(canonical_dense::buffer(),8192)};
    buf[n+n*m+m..n+n*m+2*m].to_vec()
}
fn err(a:&[f64],b:&[f64])->f64{assert_eq!(a.len(),b.len());a.iter().zip(b).map(|(a,b)|{let e=(a-b).abs();assert!(e.is_finite());e}).fold(0.,f64::max)}
struct Gpu { device:wgpu::Device,queue:wgpu::Queue,pipeline:wgpu::ComputePipeline,max_error:f64,dispatches:usize }
impl Gpu {
fn run(&mut self,x:&[f64],w:&[f64],b:&[f64],act:u32)->Vec<f64>{
    let (n,m)=(x.len(),b.len());assert_eq!(w.len(),n*m);
    let input:Vec<f32>=x.iter().chain(w).chain(b).map(|&v|v as f32).collect();
    let make=|label,contents,usage|self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor{label:Some(label),contents,usage});
    let ib=make("canonical input",bytemuck::cast_slice(&input),wgpu::BufferUsages::STORAGE);
    let p=make("canonical params",bytemuck::cast_slice(&[n as u32,m as u32,act,0]),wgpu::BufferUsages::UNIFORM);
    let ob=self.device.create_buffer(&wgpu::BufferDescriptor{label:None,size:(m*4) as u64,usage:wgpu::BufferUsages::STORAGE|wgpu::BufferUsages::COPY_SRC,mapped_at_creation:false});
    let read=self.device.create_buffer(&wgpu::BufferDescriptor{label:None,size:(m*4) as u64,usage:wgpu::BufferUsages::MAP_READ|wgpu::BufferUsages::COPY_DST,mapped_at_creation:false});
    let bind=self.device.create_bind_group(&wgpu::BindGroupDescriptor{label:None,layout:&self.pipeline.get_bind_group_layout(0),entries:&[wgpu::BindGroupEntry{binding:0,resource:ib.as_entire_binding()},wgpu::BindGroupEntry{binding:1,resource:ob.as_entire_binding()},wgpu::BindGroupEntry{binding:2,resource:p.as_entire_binding()}]});
    let mut encoder=self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor{label:None});
    {let mut pass=encoder.begin_compute_pass(&wgpu::ComputePassDescriptor{label:None,timestamp_writes:None});pass.set_pipeline(&self.pipeline);pass.set_bind_group(0,&bind,&[]);pass.dispatch_workgroups((m as u32).div_ceil(32),1,1);}
    encoder.copy_buffer_to_buffer(&ob,0,&read,0,(m*4) as u64);
    self.queue.submit([encoder.finish()]);
    let slice=read.slice(..);let(tx,rx)=mpsc::channel();slice.map_async(wgpu::MapMode::Read,move|result|{let _=tx.send(result);});
    self.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();rx.recv().unwrap().unwrap();
    let data=slice.get_mapped_range();let output:Vec<f64>=bytemuck::cast_slice::<u8,f32>(&data).iter().map(|&v|v as f64).collect();drop(data);read.unmap();
    self.dispatches+=1;self.max_error=self.max_error.max(err(&output,&dense_cpu(x,w,b,act)));assert!(self.max_error<=2e-5);
    output
}}
fn main(){
let args:Vec<String>=std::env::args().skip(1).collect();
if args.first().is_some_and(|x|x=="--verify-exact-replacement"){
if let Err(e)=source_verify::verify(&args[1..]){eprintln!("{e}");std::process::exit(2);}return;
}
let state=if args.is_empty(){None}else if args.len()==7&&args[0]=="--state"{
let v:Vec<f64>=args[1..].iter().map(|x|x.parse::<f64>().unwrap_or(f64::NAN)).collect();
if !v.iter().all(|&v|v.is_finite()&&(0.0..=1.0).contains(&v)){eprintln!("six finite measured state values in [0,1] required");std::process::exit(2);}Some(v)
}else{eprintln!("usage: ourstudio-neo-wgpu-leaf [--state s0 s1 s2 s3 s4 s5]");std::process::exit(2)};
pollster::block_on(async{
    let i=wgpu::Instance::new(&wgpu::InstanceDescriptor{backends:wgpu::Backends::METAL,..Default::default()});
    let a=i.request_adapter(&wgpu::RequestAdapterOptions{power_preference:wgpu::PowerPreference::HighPerformance,force_fallback_adapter:false,compatible_surface:None}).await.expect("Metal adapter");
    let info=a.get_info();assert_eq!(info.backend,wgpu::Backend::Metal);assert_ne!(info.device_type,wgpu::DeviceType::Cpu);println!("adapter={:?}; backend={:?}",info.name,info.backend);
    let (device,queue)=a.request_device(&wgpu::DeviceDescriptor::default()).await.unwrap();
    let module=device.create_shader_module(wgpu::ShaderModuleDescriptor{label:Some("Original canonical dense WGSL"),source:wgpu::ShaderSource::Wgsl(include_str!("dense.wgsl").into())});
    let pipeline=device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor{label:None,layout:None,module:&module,entry_point:Some("main"),compilation_options:Default::default(),cache:None});
    let mut gpu=Gpu{device,queue,pipeline,max_error:0.,dispatches:0};
    let w=numbers(include_str!("weights.txt"));assert_eq!(w.len(),48+8+88+8+48+6);
    let (e,eb,p,pb,d,db)=(&w[..48],&w[48..56],&w[56..144],&w[144..152],&w[152..200],&w[200..206]);
    if let Some(x)=state{
      let z=gpu.run(&x,e,eb,1);let z_cpu=dense_cpu(&x,e,eb,1);let mut scores=vec![];let mut scores_cpu=vec![];let mut states=vec![];let mut max_full=0f64;
      for n in 0..3{
        let action:Vec<f64>=(0..3).map(|j|if j==n{1.}else{0.}).collect();
        let mut inp=z.clone();inp.extend(&action);let mut cin=z_cpu.clone();cin.extend(&action);
        let prediction=gpu.run(&inp,p,pb,1);let out=gpu.run(&prediction,d,db,0);
        let cp=dense_cpu(&cin,p,pb,1);let co=dense_cpu(&cp,d,db,0);
        max_full=max_full.max(err(&out,&co));
        let score=|v:&[f64]|v[..3].iter().map(|v|v.clamp(0.,1.)).sum::<f64>()/3.+v[3..].iter().map(|v|v.clamp(0.,1.)).sum::<f64>()/12.;
        scores.push(score(&out));scores_cpu.push(score(&co));states.push(out);
      }
      let best=|s:&[f64]|(1..3).fold(0,|i,j|if s[j]>s[i]{j}else{i});
      max_full=max_full.max(err(&scores,&scores_cpu));assert!(max_full<=2e-5);assert_eq!(best(&scores),best(&scores_cpu));
      println!("RESULT {{\"status\":\"proposal\",\"authority\":\"proposal-only\",\"productionAuthorized\":false,\"sourceCommit\":\"c2cbb6109e4cbb66a634839ea9ac7df28638344c\",\"backend\":\"native-rust-wgpu-metal\",\"measured_state\":{:?},\"predicted_states\":{:?},\"scores\":{:?},\"subject\":\"{}\",\"action\":{},\"dispatches\":{},\"maxLayerError\":{:.12},\"maxFullError\":{:.12}}}",x,states,scores,["Nat","Int","Bool"][best(&scores)],best(&scores),gpu.dispatches,gpu.max_error,max_full);
      return;
    }
    let mut count=0;let mut reference_error=0f64;let mut sha=Sha256::new();
    for line in include_str!("fixtures.txt").lines(){
        let f=numbers(line);assert_eq!(f.len(),28);let x=&f[..6];assert!(x.iter().all(|&v|v.is_finite()&&(0.0..=1.0).contains(&v)));
        let z=gpu.run(x,e,eb,1);let mut scores=vec![];
        for n in 0..3{let mut input=z.clone();input.extend((0..3).map(|j|if j==n{1.}else{0.}));let pred=gpu.run(&input,p,pb,1);let out=gpu.run(&pred,d,db,0);reference_error=reference_error.max(err(&out,&f[6+6*n..12+6*n]));for y in &out{sha.update(y.to_le_bytes());}
            scores.push(out[..3].iter().map(|v|v.clamp(0.,1.)).sum::<f64>()/3.+out[3..].iter().map(|v|v.clamp(0.,1.)).sum::<f64>()/12.);
        }
        reference_error=reference_error.max(err(&scores,&f[24..27]));
        let action=(1..3).fold(0,|i,j|if scores[j]>scores[i]{j}else{i});assert_eq!(action,f[27] as usize);count+=1;
    }
    assert!(count>0&&reference_error<=2e-5);
    println!("teacher_cases={count}; actual_dispatches={}; canonical_rust_layer_max_error={:.9}; independent_reference_max_error={reference_error:.9}; output_sha256={:x}; authority=proposal-only",gpu.dispatches,gpu.max_error,sha.finalize());
})}
