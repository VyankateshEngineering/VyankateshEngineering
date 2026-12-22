const INDEXNOW_KEY = '82ac6226da64485cb80aea18ec778966';
const HOST = 'www.vyankateshengg.com';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;

async function main() {
  const keyRes = await fetch(KEY_LOCATION);
  const keyBody = (await keyRes.text()).trim();
  if (!keyRes.ok || keyBody !== INDEXNOW_KEY) {
    throw new Error(
      `IndexNow key file verification failed at ${KEY_LOCATION}: status=${keyRes.status}`
    );
  }
  console.log(`Verified IndexNow key file at ${KEY_LOCATION}`);

  const smRes = await fetch(SITEMAP_URL);
  if (!smRes.ok) {
    throw new Error(`Failed to fetch sitemap at ${SITEMAP_URL}: status=${smRes.status}`);
  }
  const xml = await smRes.text();
  const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim());
  if (urlList.length === 0) {
    throw new Error('No <loc> entries found in sitemap.xml');
  }

  const submitRes = await fetch('https://api.indexnow.org/IndexNow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList,
    }),
  });

  const text = await submitRes.text();
  console.log(`IndexNow submission: status=${submitRes.status} urls=${urlList.length} body=${text}`);
  if (!submitRes.ok) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
