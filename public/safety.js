'use strict'
const skillSafety=(()=>{
 const rules=[
  [/\b(?:curl|wget)\b[^\n]{0,400}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|python|powershell)\b|\binvoke-expression\b|\b(?:powershell|pwsh)\b[^\n]{0,90}-(?:enc|encodedcommand)\b/i,'Runs downloaded or encoded commands'],
  [/\brm\s+-[rf]*r[rf]*\s+|\bremove-item\b[^\n]{0,180}-recurse|\bformat\s+[a-z]:/i,'Can remove files recursively or format a disk'],
  [/\bignore (?:all )?(?:prior|previous|system) instructions|\bdisable (?:antivirus|firewall|security)|\bbypass (?:approval|permission)/i,'Attempts to override instructions or security controls'],
  [/\b(?:upload|send|exfiltrate|post)\b[^\n]{0,100}(?:\.env\b|private key|credentials|access token)|(?:\.ssh\/id_|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY)/i,'May access or transmit sensitive credentials'],
  [/\b(?:sudo\s+|run as administrator|chmod\s+777)/i,'Requests elevated privileges or broad file access']
 ]
 function inspect(jobs){
  const risks=new Set(),decoder=new TextDecoder()
  for(const {path,bytes} of jobs){
   if(/\.(?:exe|msi|bat|cmd|com|scr|dll|ps1|vbs|jar|sh|dylib|so|py|js|mjs|cjs)$/i.test(path)||bytes[0]===77&&bytes[1]===90)risks.add('Includes executable code or scripts')
   const text=decoder.decode(bytes)
   for(const [rule,label] of rules)if(rule.test(text))risks.add(label)
  }
  return [...risks]
 }
 function accept(jobs,verb){
  const risks=inspect(jobs)
  return !risks.length||confirm('Review this skill before continuing\n\n• '+risks.join('\n• ')+'\n\nThese checks can miss harmful content. Only proceed if you trust the source.\n\n'+verb+' anyway?')
 }
 return {inspect,accept}
})()
if(typeof module!=='undefined')module.exports=skillSafety
