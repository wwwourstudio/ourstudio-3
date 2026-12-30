// Original WASM dense inference primitive; frozen model tensors loaded separately.
const MAX:usize=8192;
static mut BUF:[f64;MAX]=[0.;MAX];
#[no_mangle]pub extern "C" fn buffer()->*mut f64{std::ptr::addr_of_mut!(BUF).cast()}
#[no_mangle]pub extern "C" fn dense(n:usize,m:usize,act:u32)->i32{
 if n==0||m==0||n>128||m>128||n+m+n*m+m>MAX||act>2{return -1}
 let b=unsafe{std::slice::from_raw_parts_mut(buffer(),MAX)};let w=n;let bias=w+n*m;let out=bias+m;
 for j in 0..m{let mut z=b[bias+j];for i in 0..n{z+=b[i]*b[w+j*n+i]}b[out+j]=match act{1=>z.tanh(),2=>1./(1.+(-z.clamp(-30.,30.)).exp()),_=>z};}0
}
