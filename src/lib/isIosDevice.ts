interface NavigatorInfo {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
}

/** iPhone, iPad and iPod, including iPadOS which reports a desktop (Mac) user agent. */
export function isIosDevice(info: NavigatorInfo): boolean {
  if (/iPhone|iPad|iPod/.test(info.userAgent)) return true;
  return info.platform === 'MacIntel' && info.maxTouchPoints > 1;
}
