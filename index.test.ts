import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index.html', () => {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

  it('should exist', () => {
    expect(fs.existsSync(htmlPath)).toBe(true);
  });

  it('should have the correct title', () => {
    expect(htmlContent).toContain('<title>WerkstattMaster Pro</title>');
  });

  it('should have the correct language attribute', () => {
    expect(htmlContent).toContain('<html lang="de">');
  });

  it('should have a charset meta tag', () => {
    expect(htmlContent).toContain('<meta charset="UTF-8" />');
  });

  it('should have a viewport meta tag', () => {
    expect(htmlContent).toContain('<meta name="viewport" content="width=device-width, initial-scale=1.0" />');
  });

  it('should contain the root div', () => {
    expect(htmlContent).toContain('<div id="root"></div>');
  });

  it('should have the script type module pointing to index.tsx', () => {
    expect(htmlContent).toContain('<script type="module" src="/index.tsx"></script>');
  });
  
  it('should contain basic styles for print media', () => {
      expect(htmlContent).toContain('@media print');
      expect(htmlContent).toContain('.no-print');
  });

  it('should have the importmap configured', () => {
    expect(htmlContent).toContain('<script type="importmap">');
    expect(htmlContent).toContain('"react"');
  });
});
