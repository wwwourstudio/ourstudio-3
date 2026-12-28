/** Presentation hint only. Never use browser-reported platform as identity or authorization. */
export function isDesktopMac(browser:Pick<Navigator,'platform'|'userAgent'|'maxTouchPoints'> & {
  userAgentData?:{platform?:string;mobile?:boolean}
}):boolean {
  if(browser.userAgentData?.mobile||browser.maxTouchPoints>1||/iPhone|iPad|iPod|Android|Mobile/i.test(browser.userAgent))return false
  if(browser.userAgentData?.platform)return browser.userAgentData.platform.toLowerCase()==='macos'
  return /^Mac/i.test(browser.platform)||/Macintosh/.test(browser.userAgent)
}
