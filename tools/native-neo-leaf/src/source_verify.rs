use sha2::{Sha256,Digest};
use std::{io::{Read},path::Path};
fn sha(x:&[u8])->String{format!("{:x}",Sha256::digest(x))}
fn read(path:&str,cap:u64)->Result<Vec<u8>,String>{
    let p=Path::new(path);let stat=std::fs::symlink_metadata(p).map_err(|_|"source input inaccessible")?;
    if !stat.file_type().is_file()||stat.len()>cap{return Err("regular bounded source file required".into());}
    let mut input=vec![];std::fs::File::open(p).map_err(|_| "source file inaccessible")?.take(cap+1).read_to_end(&mut input).map_err(|_|"source input could not be read")?;
    if input.len() as u64>cap||input.contains(&0)||std::str::from_utf8(&input).is_err(){return Err("bounded UTF-8 source file required".into());}Ok(input)
}
pub fn verify(a:&[String])->Result<(),String>{
    if a.len()!=6{return Err("usage --verify-exact-replacement BASE CANDIDATE BEFORE AFTER BASE_SHA CANDIDATE_SHA".into())}
    let [base,candidate,before,after,base_sha,candidate_sha]:&[String;6]=a.try_into().unwrap();
    let old=read(base,262144)?;let new=read(candidate,262144)?;let find=read(before,4096)?;let replace=read(after,4096)?;
    if find.is_empty()||find==replace||sha(&old)!=*base_sha||sha(&new)!=*candidate_sha{return Err("digest or exact edit refused".into());}
    let mut matches=old.windows(find.len()).enumerate().filter(|(_,x)|*x==find);let pos=matches.next().ok_or("expected source occurrence missing")?.0;
    if matches.next().is_some(){return Err("ambiguous source occurrence".into());}
    let expected=[&old[..pos],&replace,&old[pos+find.len()..]].concat();
    if expected!=new{return Err("candidate contains a change outside exact replacement".into());}
    println!("RESULT {{\"status\":\"exact-change-checked\",\"authority\":\"candidate-only\",\"productionAuthorized\":false,\"backend\":\"native-rust-cpu\",\"baseSha256\":\"{}\",\"candidateSha256\":\"{}\",\"beforeSha256\":\"{}\",\"afterSha256\":\"{}\",\"occurrenceCount\":1,\"changedByteOffset\":{}}}",base_sha,candidate_sha,sha(&find),sha(&replace),pos);
    Ok(())
}
