const MAX_GAMMA = 5;

/** Gamma on a log scale: the slider's middle is 1, its ends are 1/5 and 5. */
export function gammaToSlider(gamma: number): number {
  return Math.log(gamma) / Math.log(MAX_GAMMA);
}

export function sliderToGamma(position: number): number {
  return Math.round(MAX_GAMMA ** position * 100) / 100;
}
