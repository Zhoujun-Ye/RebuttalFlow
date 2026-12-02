export const site = {
  name: "RebuttalFlow",
  repository: "https://github.com/Zhoujun-Ye/RebuttalFlow",
  offline: 'work=$(mktemp -d)\npython examples/lightweight_workspace_demo/run.py --output "$work"\nrebuttal --project-dir "$work" ui',
  codex: "uvx rebuttalflow init reviews.md --client codex",
};
export const source = (path: string) => site.repository + "/blob/HEAD/" + path;
export const auditCommand = 'python examples/public_evidence_audit/review_pack.py "$(mktemp -d)"';
