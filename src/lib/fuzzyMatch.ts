/**
 * Calculate the Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  
  if (m === 0) return n;
  if (n === 0) return m;
  
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }
  
  return dp[m][n];
}

/**
 * Calculate similarity percentage between two strings (0-100)
 */
export function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 100;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  // Check for exact substring match first
  if (s2.includes(s1) || s1.includes(s2)) return 100;
  
  const distance = levenshteinDistance(s1, s2);
  const maxLength = Math.max(s1.length, s2.length);
  const similarity = ((maxLength - distance) / maxLength) * 100;
  
  return Math.round(similarity);
}

/**
 * Check if a search term matches a target string with at least the specified similarity threshold
 * @param searchTerm - The search query
 * @param target - The target string to match against
 * @param threshold - Minimum similarity percentage (default 85)
 */
export function fuzzyMatch(searchTerm: string, target: string, threshold: number = 85): boolean {
  const search = searchTerm.toLowerCase().trim();
  const targetLower = target.toLowerCase().trim();
  
  if (!search) return true;
  if (!targetLower) return false;
  
  // Exact match or substring match
  if (targetLower.includes(search) || search.includes(targetLower)) {
    return true;
  }
  
  // Check similarity of the whole strings
  const wholeSimilarity = calculateSimilarity(search, targetLower);
  if (wholeSimilarity >= threshold) return true;
  
  // Check if search matches any word in target
  const targetWords = targetLower.split(/[\s,]+/);
  for (const word of targetWords) {
    if (word.length < 2) continue;
    const wordSimilarity = calculateSimilarity(search, word);
    if (wordSimilarity >= threshold) return true;
  }
  
  // Check if any word in search matches target
  const searchWords = search.split(/[\s,]+/);
  for (const searchWord of searchWords) {
    if (searchWord.length < 2) continue;
    
    // Check against whole target
    if (targetLower.includes(searchWord)) return true;
    
    // Check against each word in target
    for (const targetWord of targetWords) {
      if (targetWord.length < 2) continue;
      const similarity = calculateSimilarity(searchWord, targetWord);
      if (similarity >= threshold) return true;
    }
  }
  
  return false;
}

/**
 * Check if search term fuzzy matches any string in an array
 */
export function fuzzyMatchArray(searchTerm: string, targets: string[], threshold: number = 85): boolean {
  return targets.some(target => fuzzyMatch(searchTerm, target, threshold));
}
