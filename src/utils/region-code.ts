const REGION_PATTERNS: Array<[RegExp, string]> = [
  [/日本|东京|大阪|tokyo|osaka|\bjp\b|🇯🇵/i, 'JP'],
  [/香港|hong\s*kong|\bhk\b|🇭🇰/i, 'HK'],
  [/新加坡|狮城|singapore|\bsg\b|🇸🇬/i, 'SG'],
  [/台湾|台北|taiwan|taipei|\btw\b|🇹🇼/i, 'TW'],
  [
    /美国|洛杉矶|圣何塞|硅谷|西雅图|纽约|美西|美东|united\s*states|\busa?\b|🇺🇸/i,
    'US',
  ],
  [/德国|法兰克福|germany|frankfurt|\bde\b|🇩🇪/i, 'DE'],
  [/英国|伦敦|united\s*kingdom|london|\buk\b|\bgb\b|🇬🇧/i, 'UK'],
  [/韩国|首尔|korea|seoul|\bkr\b|🇰🇷/i, 'KR'],
  [/加拿大|canada|\bca\b|🇨🇦/i, 'CA'],
  [/法国|巴黎|france|\bfr\b|🇫🇷/i, 'FR'],
  [/荷兰|阿姆斯特丹|netherlands|\bnl\b|🇳🇱/i, 'NL'],
  [/澳大利亚|澳洲|悉尼|australia|\bau\b|🇦🇺/i, 'AU'],
  [/直连|direct/i, 'CN'],
]

export const extractRegionCode = (name?: string): string => {
  if (!name) return 'PX'
  for (const [pattern, code] of REGION_PATTERNS) {
    if (pattern.test(name)) return code
  }
  const letters = name.replace(/[^A-Za-z]/g, '').toUpperCase()
  return letters.length >= 2 ? letters.slice(0, 2) : 'PX'
}
