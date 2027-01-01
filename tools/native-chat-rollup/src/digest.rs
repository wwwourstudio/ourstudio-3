use sha2::{Digest as ShaDigest, Sha256};
use crate::model::*;

/// Tagged, length-prefixed fields; no ambiguous string concatenation.
pub(crate) struct Hasher(Sha256);
impl Hasher {
    pub(crate) fn new(tag: &str) -> Self { let mut h = Self(Sha256::new()); h.text(tag); h }
    pub(crate) fn bytes(&mut self, b: &[u8]) { self.0.update((b.len() as u64).to_be_bytes()); self.0.update(b); }
    pub(crate) fn text(&mut self, s: &str) { self.bytes(s.as_bytes()); }
    pub(crate) fn number(&mut self, n: usize) { self.bytes(&(n as u64).to_be_bytes()); }
    pub(crate) fn digest(&mut self, d: Digest) { self.bytes(&d.0); }
    pub(crate) fn finish(self) -> Digest { Digest(self.0.finalize().into()) }
}
pub fn scope_digest(scope: &Scope) -> Digest {
    let mut h = Hasher::new("ourstudio.chat-rollup.scope.v1");
    h.digest(scope.owner); h.text(&scope.project); h.text(match scope.kind { WorkspaceKind::Protected => "protected", WorkspaceKind::Site => "site" }); h.finish()
}
pub fn original_digest(original: &OriginalEntry) -> Digest {
    let mut h = Hasher::new("ourstudio.chat-rollup.original.v1");
    h.digest(original.scope); h.number(original.ordinal); h.text(&original.id); h.text(&original.actor);
    h.text(&original.request); h.text(&original.reply); h.number(original.requirements.len());
    for value in &original.requirements { h.text(value); }
    h.finish()
}
fn outcome_name(outcome: Outcome) -> &'static str {
    match outcome { Outcome::Historical=>"historical", Outcome::Verified=>"verified", Outcome::Failed=>"failed", Outcome::Stopped=>"stopped", Outcome::Running=>"running", Outcome::Waiting=>"waiting", Outcome::Review=>"review", Outcome::Draft=>"draft", Outcome::Planned=>"planned" }
}
fn phase_name(phase: RunPhase) -> &'static str {
    match phase { RunPhase::Request=>"request", RunPhase::Leaf=>"leaf", RunPhase::Assembly=>"assembly", RunPhase::Compile=>"compile" }
}
fn evidence_name(kind: EvidenceKind) -> &'static str {
    match kind { EvidenceKind::Worker=>"worker", EvidenceKind::Compiler=>"compiler", EvidenceKind::ReplayedBuild=>"replayed-build", EvidenceKind::Graph=>"graph", EvidenceKind::Version=>"version", EvidenceKind::Diagnostic=>"diagnostic" }
}
pub fn archive_digest(scope: &Scope, revision: Digest, records: &[EntryMeta]) -> Digest {
    let mut h = Hasher::new("ourstudio.chat-rollup.archive.v1");
    h.digest(scope_digest(scope)); h.digest(revision); h.number(records.len());
    for record in records {
        h.number(record.ordinal); h.text(&record.id); h.digest(record.scope); h.digest(record.original_digest); h.text(outcome_name(record.outcome)); h.digest(record.revision); h.text(&record.revision_ref);
        if let Some(run) = &record.run { h.text("run"); h.text(&run.id); h.text(phase_name(run.phase)); h.digest(run.revision); } else { h.text("no-run"); }
        h.number(record.evidence.len());
        for evidence in &record.evidence {
            h.text(&evidence.id); h.digest(evidence.digest); h.digest(evidence.scope); h.digest(evidence.revision); h.text(evidence_name(evidence.kind));
        }
    }
    h.finish()
}
