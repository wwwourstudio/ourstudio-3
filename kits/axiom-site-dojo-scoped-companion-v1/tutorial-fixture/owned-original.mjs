// Original ease function authored specifically for this fixture. No third-party media/code.
export function easedProgress(progress) {
 const p=Math.max(0,Math.min(1,progress));
 return 100*(p<=.5?2*p*p:1-2*(1-p)**2);
}
