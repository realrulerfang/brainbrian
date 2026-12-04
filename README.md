# NEURAL FORM — Armstrong

A full-screen Three.js scene with a translucent human head shell, anatomical brain model, a dense neural network, animated synapses, and free orbit/zoom controls.

## The Tripo head model

The page uses the public Tripo Studio model supplied for this project:

`https://studio.tripo3d.ai/3d-model/a-high-detail-portrait-of-a-bald-man-with-fair-skin-light-eyes-and-a-4267f7ce-5291-4168-aa0c-9df1fff78582`

Tripo's public model page exposes a preview but its project API does not send browser CORS headers. The included Vercel function (`api/tripo-model.js`) resolves the public project ID to its current signed GLB URL and streams the mesh from the same origin. The function does not need a Tripo API key for this public model.

## Deploy

Deploy the **contents of this folder** to Vercel. The `/api/tripo-model` serverless endpoint is required for the head to load. Opening `index.html` directly with `file://` will not work because the GLB is fetched through that API route.

## Viewer controls

- Drag with left mouse button: orbit freely.
- Mouse wheel: zoom.
- Shift + drag: roll the camera around the viewing axis.
- Double click: reset view.

The brain model and moving neural impulses are visual simulation, not biological data.
