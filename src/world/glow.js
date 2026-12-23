// What glows: meshes on this layer get bloom in the effects chunk.
export const BLOOM_LAYER = 10;
export const glow = (mesh) => mesh?.layers.enable(BLOOM_LAYER);
