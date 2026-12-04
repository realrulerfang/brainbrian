// Vercel serverless endpoint that resolves a public Tripo Studio project to its GLB.
// The Tripo project API does not expose browser CORS headers, so this same-origin
// endpoint retrieves the signed model URL and streams the GLB to the Three.js viewer.

const PROJECT_ID = '4267f7ce-5291-4168-aa0c-9df1fff78582';
const PROJECT_API = `https://api.tripo3d.ai/v2/studio/project/detail/v3/${PROJECT_ID}?locale=en`;

function findModelUrl(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 12) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findModelUrl(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const preferred = ['model_url', 'modelUrl', 'pbr_model_url', 'model_file_url', 'download_url', 'mesh_url'];
  for (const key of preferred) {
    const v = value[key];
    if (typeof v === 'string' && /^https:\/\//i.test(v) && /\.glb(?:\?|$)/i.test(v)) return v;
  }
  for (const child of Object.values(value)) {
    const found = findModelUrl(child, depth + 1);
    if (found) return found;
  }
  return null;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method not allowed');
  }

  try {
    const metaResponse = await fetch(PROJECT_API, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Referer: 'https://studio.tripo3d.ai/',
        'User-Agent': 'Mozilla/5.0 NeuralFormViewer/1.0'
      }
    });
    if (!metaResponse.ok) {
      const detail = (await metaResponse.text()).slice(0, 500);
      console.error('Tripo project lookup failed:', metaResponse.status, detail);
      return res.status(502).send(`Tripo project lookup failed (${metaResponse.status}).`);
    }

    const metadata = await metaResponse.json();
    const modelUrl = findModelUrl(metadata);
    if (!modelUrl) {
      console.error('No GLB model_url in Tripo response:', JSON.stringify(metadata).slice(0, 1500));
      return res.status(502).send('Tripo did not return a public GLB model URL.');
    }

    const modelHost = new URL(modelUrl).hostname.toLowerCase();
    if (!(modelHost.endsWith('.tripo3d.ai') || modelHost.endsWith('.tripo3d.com'))) {
      console.error('Unexpected Tripo model host:', modelHost);
      return res.status(502).send('Tripo returned an unexpected model host.');
    }

    const modelResponse = await fetch(modelUrl, { headers: { Accept: 'model/gltf-binary, application/octet-stream, */*' } });
    if (!modelResponse.ok || !modelResponse.body) {
      console.error('Tripo GLB download failed:', modelResponse.status);
      return res.status(502).send(`Tripo GLB download failed (${modelResponse.status}).`);
    }

    res.setHeader('Content-Type', 'model/gltf-binary');
    res.setHeader('Content-Disposition', 'inline; filename="armstrong-tripo-head.glb"');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    if (modelResponse.headers.get('content-length')) {
      res.setHeader('Content-Length', modelResponse.headers.get('content-length'));
    }

    if (req.method === 'HEAD') return res.status(200).end();

    // Stream instead of buffering the full textured mesh in server memory.
    const { Readable } = require('node:stream');
    return Readable.fromWeb(modelResponse.body).pipe(res);
  } catch (error) {
    console.error('Tripo head proxy error:', error);
    return res.status(500).send('Could not load the Tripo 3D model.');
  }
};
