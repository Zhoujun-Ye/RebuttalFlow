export const site = {
  name: "RebuttalFlow",
  repository: "https://github.com/Zhoujun-Ye/RebuttalFlow",
};
export const source = (path: string) => site.repository + "/blob/HEAD/" + path;
export const auditCommand = 'python examples/public_evidence_audit/review_pack.py "$(mktemp -d)"';
