/**
 * Codeparser.js — Parses GPT code responses into file structures.
 * GitHub push functionality has been removed.
 */

function parseCodeResponse(gptResponse) {
  const files = [];

  const method1Files = extractTripleHashFormat(gptResponse);
  files.push(...method1Files);

  const method2Files = extractCodeBlocksWithPaths(gptResponse);
  files.push(...method2Files);

  const method3Files = extractStructuredFileBlocks(gptResponse);
  files.push(...method3Files);

  const uniqueFiles = deduplicateFiles(files);
  const validFiles = validateFiles(uniqueFiles);

  if (validFiles.length === 0) {
    throw new Error('No valid files could be extracted from GPT response');
  }

  return validFiles;
}

function extractTripleHashFormat(response) {
  const files = [];
  const sections = response.split(/^###\s+/gm);
  for (let i = 1; i < sections.length; i++) {
    const section = sections[i];
    const lines = section.split('\n');
    const filepath = lines[0].trim();
    let code = lines.slice(1).join('\n').trim();
    code = code.replace(/^```[\w]*\n?/gm, '').replace(/\n?```$/gm, '').trim();
    if (filepath && code && code.length > 10) {
      files.push({ filepath, code });
    }
  }
  return files;
}

function extractCodeBlocksWithPaths(response) {
  const files = [];
  const pattern1 = /```[\w]*:([^\n]+)\n([\s\S]*?)```/g;
  let match;
  while ((match = pattern1.exec(response)) !== null) {
    const filepath = match[1].trim();
    const code = match[2].trim();
    if (filepath && code) files.push({ filepath, code });
  }
  return files;
}

function extractStructuredFileBlocks(response) {
  const files = [];
  const pattern = /\*\*(?:File|Path):\s*`?([^`\n*]+?)`?\*\*\s*\n```[\w]*\n([\s\S]*?)```/gi;
  let match;
  while ((match = pattern.exec(response)) !== null) {
    const filepath = match[1].trim();
    const code = match[2].trim();
    if (filepath && code) files.push({ filepath, code });
  }
  return files;
}

function deduplicateFiles(files) {
  const fileMap = new Map();
  for (const file of files) {
    const key = file.filepath.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
    const existing = fileMap.get(key);
    if (!existing || file.code.length > existing.code.length) {
      fileMap.set(key, file);
    }
  }
  return Array.from(fileMap.values());
}

function validateFiles(files) {
  return files.filter(file =>
    file.filepath &&
    typeof file.filepath === 'string' &&
    file.code &&
    typeof file.code === 'string' &&
    file.code.length >= 10 &&
    /\.[a-zA-Z0-9]{1,10}$/.test(file.filepath)
  );
}

function cleanFilePath(filepath, repoName = '') {
  let cleaned = filepath.trim().replace(/['"]/g, '').replace(/\\/g, '/');
  if (repoName) cleaned = cleaned.replace(new RegExp(`^${repoName}/`, 'i'), '');
  return cleaned.replace(/^\/+/, '');
}

function logFileStructure(files, logFn = console.log) {
  logFn('\n📂 FILE STRUCTURE:');
  files.forEach(f => logFn(`  📄 ${f.filepath}`));
}

export { parseCodeResponse, cleanFilePath, logFileStructure, validateFiles };
