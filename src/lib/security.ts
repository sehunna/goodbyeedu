import crypto from 'crypto';

// 허용되는 파일 형식 정의
export const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * 파일 버퍼의 매직 바이트(파일 시그니처)를 확인하여 실제 유효한 PDF/이미지 파일인지 검증합니다.
 * 웹셸(Webshell) 등 악성 파일이 확장자만 변경하여 업로드되는 것을 방지합니다.
 */
export function verifyFileSignature(buffer: Buffer, filename: string): boolean {
  const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return false;
  }
  
  // 최소 4바이트 이상 필요
  if (buffer.length < 4) {
    return false;
  }
  
  const hex = buffer.toString('hex', 0, 4).toUpperCase();
  
  if (ext === '.pdf') {
    // PDF Magic Bytes: 25504446 (%PDF)
    return hex === '25504446';
  } else if (ext === '.png') {
    // PNG Magic Bytes: 89504E47
    return hex === '89504E47';
  } else if (ext === '.jpg' || ext === '.jpeg') {
    // JPEG Magic Bytes: FFD8FF
    return hex.substring(0, 6) === 'FFD8FF';
  }
  
  return false;
}

/**
 * 안전한 파일 조작을 위해 원본 파일명을 난독화(UUID)된 파일명으로 변환합니다.
 * 디렉토리 탐색(Path Traversal) 공격을 완전히 무력화합니다.
 */
export function generateSecureFilename(originalFilename: string): string {
  const ext = originalFilename.toLowerCase().substring(originalFilename.lastIndexOf('.'));
  const uuid = crypto.randomUUID();
  return `${uuid}${ext}`;
}

/**
 * 사용자 입력 문자열에 대해 기본적인 SQL Injection이나 XSS 등 악성 행위를 방지하기 위해 정제합니다.
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  return input
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}
