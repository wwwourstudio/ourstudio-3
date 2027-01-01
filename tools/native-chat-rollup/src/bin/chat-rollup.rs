#![forbid(unsafe_code)]
use std::io::{self, Read, Write};
use ourstudio_native_chat_rollup::*;
const MAX_WIRE: usize = 9 * 1024 * 1024;

struct Reader<'a> { data: &'a [u8], at: usize }
impl<'a> Reader<'a> {
    fn take(&mut self,n:usize)->Result<&'a [u8],()> { let end=self.at.checked_add(n).ok_or(())?; let out=self.data.get(self.at..end).ok_or(())?; self.at=end; Ok(out) }
    fn byte(&mut self)->Result<u8,()> { Ok(self.take(1)?[0]) }
    fn number(&mut self,max:usize)->Result<usize,()> { let n=u32::from_be_bytes(self.take(4)?.try_into().map_err(|_|())?) as usize; if n>max { Err(()) } else { Ok(n) } }
    fn text(&mut self,max:usize)->Result<String,()> { let n=self.number(max)?; Ok(std::str::from_utf8(self.take(n)?).map_err(|_|())?.to_owned()) }
    fn digest(&mut self)->Result<Digest,()> { Ok(Digest(self.take(32)?.try_into().map_err(|_|())?)) }
}
fn outcome(v:u8)->Result<Outcome,()> { Ok(match v {0=>Outcome::Historical,1=>Outcome::Verified,2=>Outcome::Failed,3=>Outcome::Stopped,4=>Outcome::Running,5=>Outcome::Waiting,6=>Outcome::Review,7=>Outcome::Draft,8=>Outcome::Planned,_=>return Err(())}) }
fn phase(v:u8)->Result<RunPhase,()> { Ok(match v {0=>RunPhase::Request,1=>RunPhase::Leaf,2=>RunPhase::Assembly,3=>RunPhase::Compile,_=>return Err(())}) }
fn kind(v:u8)->Result<EvidenceKind,()> { Ok(match v {0=>EvidenceKind::Worker,1=>EvidenceKind::Compiler,2=>EvidenceKind::ReplayedBuild,3=>EvidenceKind::Graph,4=>EvidenceKind::Version,5=>EvidenceKind::Diagnostic,_=>return Err(())}) }
fn record(r:&mut Reader<'_>)->Result<EntryMeta,()> {
    let ordinal=r.number(MAX_RECORDS)?;let id=r.text(200)?;let scope=r.digest()?;let original_digest=r.digest()?;let outcome=outcome(r.byte()?)?;let revision=r.digest()?;let revision_ref=r.text(200)?;
    let run=match r.byte()? {0=>None,1=>Some(RunRef{id:r.text(200)?,phase:phase(r.byte()?)?,revision:r.digest()?}),_=>return Err(())};
    let count=r.number(MAX_EVIDENCE)?;let mut evidence=Vec::with_capacity(count);
    for _ in 0..count { evidence.push(EvidenceRef{id:r.text(200)?,digest:r.digest()?,scope:r.digest()?,revision:r.digest()?,kind:kind(r.byte()?)?}); }
    Ok(EntryMeta{ordinal,id,scope,original_digest,outcome,run,revision,revision_ref,evidence})
}
fn original(r:&mut Reader<'_>)->Result<OriginalEntry,()> {
    let ordinal=r.number(MAX_RECORDS)?;let id=r.text(200)?;let scope=r.digest()?;let actor=r.text(120)?;let request=r.text(MAX_ENTRY_BYTES)?;let reply=r.text(MAX_ENTRY_BYTES)?;
    let count=r.number(MAX_REQUIREMENTS)?;let mut requirements=Vec::with_capacity(count);for _ in 0..count {requirements.push(r.text(MAX_ENTRY_BYTES)?);}
    Ok(OriginalEntry{ordinal,id,scope,actor,request,reply,requirements})
}
fn run(data:&[u8])->Result<[u8;64],()> {
    let mut r=Reader{data,at:0};if r.take(5)?!=b"OSCR1" {return Err(());}
    let op=r.byte()?;if op>2 {return Err(());} // plan, summary, explicitly requested reconstruction
    let owner=r.digest()?;let project=r.text(200)?;let scope=Scope{owner,project,kind:WorkspaceKind::Protected};
    let revision=r.digest()?;let archive=r.digest()?;let count=r.number(MAX_RECORDS)?;let page=r.number(MAX_RECORDS)?;let expected_index=r.digest()?;
    let mut records=Vec::with_capacity(count);for _ in 0..count {records.push(record(&mut r)?);}
    let n=r.number(PAGE_SIZE)?;let mut originals=Vec::with_capacity(n);for _ in 0..n {originals.push(original(&mut r)?);}
    if r.at!=data.len() {return Err(());}
    let index=RollupIndex::new(scope,revision,archive,count,records).map_err(|_|())?;
    let index_digest=index.index_digest();let cursor=Cursor{index_digest,page};
    let result=if op==0 {if n!=0||expected_index.0!=[0;32] {return Err(());}index.plan(cursor).map_err(|_|())?;index_digest}
      else {if index_digest!=expected_index {return Err(());}if op==1 {build_page(&index,cursor,&originals).map_err(|_|())?.content_digest}else{build_reconstruction(&index,cursor,&originals).map_err(|_|())?.content_digest}};
    let mut out=[0;64];out[..32].copy_from_slice(&index_digest.0);out[32..].copy_from_slice(&result.0);Ok(out)
}
fn main() {
    // Fixed binary input on stdin; no command arguments, no path access, no raw logs.
    if std::env::args_os().count()!=1 {std::process::exit(2);}
    let mut input=Vec::new();if io::stdin().take((MAX_WIRE+1) as u64).read_to_end(&mut input).is_err()||input.len()>MAX_WIRE {std::process::exit(2);}
    match run(&input) {Ok(result)=>if io::stdout().write_all(&result).is_err(){std::process::exit(2);},Err(())=>std::process::exit(2)}
}
