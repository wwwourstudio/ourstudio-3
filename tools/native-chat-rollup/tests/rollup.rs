use ourstudio_native_chat_rollup::*;
fn d(v:u8)->Digest { Digest([v;32]) }
fn scope(kind:WorkspaceKind)->Scope { Scope{owner:d(1),project:if kind==WorkspaceKind::Protected { "system:ourstudio" } else { "site-42" }.into(),kind} }
fn fixture(kind:WorkspaceKind,count:usize)->(Scope,Vec<EntryMeta>,Vec<OriginalEntry>) {
    let scope=scope(kind);let sid=scope_digest(&scope);
    let originals:Vec<_>=(0..count).map(|i|OriginalEntry{ordinal:i,id:format!("message-{i}"),scope:sid,actor:"Dojo".into(),request:format!("Request {i}"),reply:format!("Reply {i}"),requirements:vec![format!("Requirement {i}")]}).collect();
    let meta=originals.iter().map(|o|EntryMeta{ordinal:o.ordinal,id:o.id.clone(),scope:sid,original_digest:original_digest(o),outcome:Outcome::Historical,run:None,revision:d(2),revision_ref:"a".repeat(40),evidence:vec![]}).collect();
    (scope,meta,originals)
}
fn index(s:Scope,records:Vec<EntryMeta>)->Result<RollupIndex,RollupError>{let archive=archive_digest(&s,d(3),&records);RollupIndex::new(s,d(3),archive,records.len(),records)}
fn err(result:Result<RollupIndex,RollupError>)->RollupError {result.err().expect("validation must fail")}
fn evidence(sid:Digest,kind:EvidenceKind)->EvidenceRef { EvidenceRef{id:"receipt-1".into(),digest:d(4),scope:sid,revision:d(2),kind} }
#[test]
fn stable_pages_and_exact_recovery() {
    let (s,m,o)=fixture(WorkspaceKind::Protected,49); let a=index(s.clone(),m.clone()).unwrap();let b=index(s,m).unwrap();
    assert_eq!(a.historical_count(),25);assert_eq!(a.total_pages(),3);assert_eq!(a.index_digest(),b.index_digest());
    let c=Cursor{index_digest:a.index_digest(),page:1};let plan=a.plan(c).unwrap();assert_eq!(plan.references.len(),10);assert_eq!(plan.references[0].ordinal,10);
    let p=build_page(&a,c,&o[10..20]).unwrap();let q=build_page(&b,c,&o[10..20]).unwrap();assert!(p==q);assert!(!p.production_authorized);
    let prompt=build_reconstruction(&a,c,&o[10..20]).unwrap();let same=build_reconstruction(&b,c,&o[10..20]).unwrap();assert!(prompt==same);assert!(!prompt.production_authorized);
    assert!(prompt.text.contains("Original request: \"Request 10\""));assert!(prompt.text.contains("Requirement reference: \"Requirement 10\""));assert!(prompt.text.contains("never publish automatically"));assert_eq!(p.rows[0].recorded_outcome,"Historical conversation; unverified");
    assert_eq!(a.plan(Cursor{index_digest:a.index_digest(),page:2}).unwrap().references.len(),5);
    assert_eq!(a.plan(Cursor{index_digest:d(9),page:0}).err(),Some(RollupError::StaleCursor));
    assert_eq!(a.plan(Cursor{index_digest:a.index_digest(),page:3}).err(),Some(RollupError::InvalidPage));
}
#[test]
fn ordinary_threshold_and_active_runs() {
    let(s,m,_)=fixture(WorkspaceKind::Site,79);assert_eq!(index(s,m).unwrap().historical_count(),0);
    let(s,mut m,_)=fixture(WorkspaceKind::Protected,75);let sid=scope_digest(&s);
    for (i,phase,outcome) in [(1,RunPhase::Request,Outcome::Historical),(2,RunPhase::Leaf,Outcome::Running),(3,RunPhase::Compile,Outcome::Verified)] {
        m[i].run=Some(RunRef{id:"completed".into(),phase,revision:d(2)});m[i].outcome=outcome;
    }
    m[3].evidence=vec![evidence(sid,EvidenceKind::Compiler)];
    m[4].run=Some(RunRef{id:"open-run".into(),phase:RunPhase::Request,revision:d(2)});
    m[5].run=Some(RunRef{id:"open-run".into(),phase:RunPhase::Leaf,revision:d(2)});m[5].outcome=Outcome::Running;
    m[6].outcome=Outcome::Review;m[7].outcome=Outcome::Waiting;m[8].outcome=Outcome::Draft;
    m[9].run=Some(RunRef{id:"recent-run".into(),phase:RunPhase::Request,revision:d(2)});
    m[74].run=Some(RunRef{id:"recent-run".into(),phase:RunPhase::Compile,revision:d(2)});m[74].outcome=Outcome::Failed;
    let idx=index(s,m).unwrap();let first=idx.plan(Cursor{index_digest:idx.index_digest(),page:0}).unwrap();let ord:Vec<_>=first.references.iter().map(|r|r.ordinal).collect();
    assert!(ord.contains(&1)&&ord.contains(&2)&&ord.contains(&3));for i in 4..=9 {assert!(!ord.contains(&i));}
}
#[test]
fn rejects_duplicate_missing_scope_and_revision() {
    let (s,m,_)=fixture(WorkspaceKind::Protected,40);
    let mut records=m.clone();records[1].id=records[0].id.clone();assert_eq!(err(index(s.clone(),records)),RollupError::DuplicateRecord);
    let mut records=m.clone();records[1].ordinal=3;assert_eq!(err(index(s.clone(),records)),RollupError::MissingRecord);
    let mut records=m.clone();records[1].scope=d(8);assert_eq!(err(index(s.clone(),records)),RollupError::WrongScope);
    let mut records=m.clone();records[1].outcome=Outcome::Verified;assert_eq!(err(index(s.clone(),records)),RollupError::MissingEvidence);
    let mut records=m.clone();let mut e=evidence(scope_digest(&s),EvidenceKind::Compiler);e.revision=d(9);records[1].evidence=vec![e];assert_eq!(err(index(s.clone(),records)),RollupError::WrongRevision);
    assert_eq!(err(RollupIndex::new(s.clone(),d(3),d(4),m.len(),m.clone())),RollupError::InvalidArchive);
    assert_eq!(err(RollupIndex::new(s.clone(),d(3),d(4),m.len()+1,m)),RollupError::MissingRecord);
}
#[test]
fn original_digest_scope_and_bounds_are_enforced() {
    let (s,m,o)=fixture(WorkspaceKind::Protected,45);let i=index(s,m).unwrap();let c=Cursor{index_digest:i.index_digest(),page:0};
    let mut rows=o[..10].to_vec();rows[0].reply.push('x');assert_eq!(build_page(&i,c,&rows).err(),Some(RollupError::InvalidOriginal));
    let mut rows=o[..10].to_vec();rows[0].scope=d(9);assert_eq!(build_page(&i,c,&rows).err(),Some(RollupError::WrongScope));
    let mut rows=o[..10].to_vec();rows.swap(0,1);assert_eq!(build_page(&i,c,&rows).err(),Some(RollupError::MissingRecord));
    assert_eq!(build_page(&i,c,&o[..9]).err(),Some(RollupError::MissingRecord));
    let mut rows=o[..10].to_vec();rows[0].reply="x".repeat(MAX_ENTRY_BYTES+1);assert_eq!(build_page(&i,c,&rows).err(),Some(RollupError::Oversized));
    let (s,mut m,mut o)=fixture(WorkspaceKind::Protected,45);
    for j in 0..10 {o[j].reply="a".repeat(10_000);m[j].original_digest=original_digest(&o[j]);}
    let idx=index(s,m).unwrap();assert_eq!(build_page(&idx,Cursor{index_digest:idx.index_digest(),page:0},&o[..10]).err(),Some(RollupError::Oversized));
}
#[test]
fn technical_text_disclosed_only_in_explicit_prompt() {
    let (s,mut m,mut o)=fixture(WorkspaceKind::Protected,40);o[0].reply="```\nprivate original code\n```".into();m[0].original_digest=original_digest(&o[0]);
    let idx=index(s,m).unwrap();let p=build_page(&idx,Cursor{index_digest:idx.index_digest(),page:0},&o[..10]).unwrap();
    assert!(!p.rows[0].reply_excerpt.contains("private original code"));assert!(build_reconstruction(&idx,Cursor{index_digest:idx.index_digest(),page:0},&o[..10]).unwrap().text.contains("private original code"));
}
#[test]
fn owner_and_archive_digests_prevent_replay() {
    let (s,m,_)=fixture(WorkspaceKind::Protected,40);let old=archive_digest(&s,d(3),&m);
    let mut other=s.clone();other.owner=d(8);assert_ne!(scope_digest(&other),scope_digest(&s));assert_eq!(err(RollupIndex::new(other,d(3),old,m.len(),m.clone())),RollupError::WrongScope);
    assert_eq!(err(RollupIndex::new(s,d(4),old,m.len(),m)),RollupError::InvalidArchive);
}

#[test]
fn independent_sha256_reference_vectors() {
    let (s,_,o)=fixture(WorkspaceKind::Protected,1);
    assert_eq!(scope_digest(&s).to_string(),"051471837e5cc175a9288cee617a380ad305cd90adde1d3e7e04ec1c1a7b97e6");
    assert_eq!(original_digest(&o[0]).to_string(),"5f51e6d3f49587063a85227c6aaccb90e69ff49a6f263fa0bf707cd59498a1d4");
}

#[test]
fn oversized_index_and_reserved_scope_are_rejected() {
    let (s,mut m,_)=fixture(WorkspaceKind::Protected,10_000);
    let sid=scope_digest(&s);
    for row in &mut m {
        row.evidence=(0..MAX_EVIDENCE).map(|j|EvidenceRef{id:format!("receipt-{j}-{}", "x".repeat(150)),digest:d(6),scope:sid,revision:d(2),kind:EvidenceKind::Worker}).collect();
    }
    assert_eq!(err(index(s.clone(),m)),RollupError::Oversized);
    let mut invalid=s;invalid.kind=WorkspaceKind::Site;
    assert_eq!(err(index(invalid,vec![])),RollupError::InvalidScope);
}
