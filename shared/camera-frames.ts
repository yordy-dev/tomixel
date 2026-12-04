export const cameraFrames = [
  { id: 'normal', name: 'Normal', animated: false },
  { id: 'feather', name: 'Fader H', animated: false },
  { id: 'floating', name: 'Floating', animated: false },
  { id: 'glass', name: 'Liquid Glass', animated: true },
  { id: 'trazo', name: 'Trazo', animated: true },
  { id: 'pulse', name: 'Pulso', animated: true },
  { id: 'bubble', name: 'Bubble', animated: true },
  { id: 'water', name: 'Water Wave', animated: true }
] as const;
export type CameraFrame = typeof cameraFrames[number]['id'];
