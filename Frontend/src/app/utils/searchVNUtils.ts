// utils/searchUtils.ts

/**
 * Bỏ dấu tiếng Việt
 * "Thuốc cúm" -> "Thuoc cum"
 */
export function removeVietnameseTones(str: string): string {
  if (!str) return '';
  
  // Normalize Unicode (tách dấu ra khỏi chữ)
  str = str.normalize('NFD');
  
  // Xóa các dấu
  str = str.replace(/[\u0300-\u036f]/g, '');
  
  // Thay thế các ký tự đặc biệt tiếng Việt
  str = str.replace(/đ/g, 'd').replace(/Đ/g, 'D');
  
  return str;
}

/**
 * So sánh 2 string có giống nhau không (không phân biệt dấu)
 */
export function compareVietnamese(str1: string, str2: string): boolean {
  const normalized1 = removeVietnameseTones(str1.toLowerCase());
  const normalized2 = removeVietnameseTones(str2.toLowerCase());
  return normalized1 === normalized2;
}

/**
 * Check xem text có chứa keyword không (không phân biệt dấu)
 */
export function includesVietnamese(text: string, keyword: string): boolean {
  if (!text || !keyword) return false;
  
  const normalizedText = removeVietnameseTones(text.toLowerCase());
  const normalizedKeyword = removeVietnameseTones(keyword.toLowerCase());
  
  return normalizedText.includes(normalizedKeyword);
}

/**
 * Search nâng cao: Multi-word, không dấu, AND logic
 * Ví dụ: "thuoc cum" tìm được "Thuốc cúm"
 */
export function searchVietnamese(text: string, query: string): boolean {
  if (!query || query.trim() === '') return true;
  
  // Normalize text
  const normalizedText = removeVietnameseTones(text.toLowerCase());
  
  // Tách query thành các từ
  const keywords = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(word => word.length > 0)
    .map(word => removeVietnameseTones(word));
  
  // Check tất cả keywords có xuất hiện không (AND logic)
  return keywords.every(keyword => normalizedText.includes(keyword));
}

/**
 * Highlight text với keywords (có hỗ trợ không dấu)
 * Trả về HTML string với <mark> tag
 */
export function highlightVietnamese(text: string, query: string): string {
  if (!query || query.trim() === '') return text;
  
  const keywords = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(word => word.length > 0);
  
  let result = text;
  
  keywords.forEach(keyword => {
    // Tạo regex để tìm từ (có hoặc không dấu)
    const normalizedKeyword = removeVietnameseTones(keyword);
    
    // Tìm và highlight
    const regex = new RegExp(
      `(${escapeRegex(keyword)}|${escapeRegex(normalizedKeyword)})`,
      'gi'
    );
    
    result = result.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
  });
  
  return result;
}

/**
 * Escape special characters for regex
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Get matched positions (for custom highlighting)
 */
export function getMatchPositions(text: string, query: string): Array<[number, number]> {
  if (!query || query.trim() === '') return [];
  
  const normalizedText = removeVietnameseTones(text.toLowerCase());
  const keywords = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(word => word.length > 0)
    .map(word => removeVietnameseTones(word));
  
  const positions: Array<[number, number]> = [];
  
  keywords.forEach(keyword => {
    let index = normalizedText.indexOf(keyword);
    while (index !== -1) {
      positions.push([index, index + keyword.length]);
      index = normalizedText.indexOf(keyword, index + 1);
    }
  });
  
  return positions.sort((a, b) => a[0] - b[0]);
}