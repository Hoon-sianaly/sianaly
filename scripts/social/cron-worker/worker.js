// Cloudflare Worker (free plan) that wakes the "Daily social posts" GitHub workflow on time.
// GitHub's own schedule can start hours late, so this calls it at 06:20 and 18:20 KST.
// The workflow then waits until 06:30 / 18:30 and posts. GitHub's own schedule stays as a backup;
// whichever run comes second sees the slot is already posted and stops.
//
// Setup (plain Korean steps): scripts/SOCIAL-AUTOPOST.md, section "제시간에 올리기 (Cloudflare 예약)".
// Needs one secret on the Worker: GH_TOKEN = a GitHub fine-grained token for Hoon-sianaly/sianaly
// with only "Actions: Read and write".
const REPO = 'Hoon-sianaly/sianaly';
const WORKFLOW = 'social-daily.yml';

async function dispatch(env) {
  if (!env.GH_TOKEN) throw new Error('GH_TOKEN secret is missing.');
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'social-cron-worker',
    },
    // slot "auto" picks the post time that is coming up (or just passed), so one Worker serves both times.
    body: JSON.stringify({ref: 'main', inputs: {slot: 'auto', upload: 'true', force: 'false'}}),
  });
  if (res.status !== 204) throw new Error(`GitHub answered ${res.status}: ${await res.text()}`);
  console.log('Started the Daily social posts workflow.');
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(dispatch(env));
  },
  // Nothing to see from the web; the Worker only runs on its schedule.
  async fetch() {
    return new Response('Not found', {status: 404});
  },
};
