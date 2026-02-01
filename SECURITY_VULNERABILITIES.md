# Security Vulnerabilities & Mitigations

_Last updated: 2025-11-27_

## Fixed Vulnerabilities ✅

### Nodemailer (CVE-2024-XXXX)
- **Status**: ✅ **FIXED**
- **Package**: `nodemailer`
- **Previous Version**: 6.9.8 (common-library), 7.0.9 (backend, lambda)
- **Updated Version**: 7.0.11 (all packages)
- **Vulnerability**: Email to unintended domain due to interpretation conflict
- **Fix**: Upgraded to 7.0.11 which addresses the vulnerability
- **Location**: `common-library/package.json`, `backend/package.json`, `lambdas/process-data/package.json`

## Known Vulnerabilities (Mitigated) ⚠️

### xlsx (SheetJS) - Prototype Pollution & ReDoS
- **Status**: ⚠️ **MITIGATED** (Not fully fixed due to npm registry limitation)
- **Package**: `xlsx`
- **Current Version**: 0.18.5 (latest available on npm)
- **Vulnerable Versions**: All versions up to 0.19.2
- **Fixed Version**: 0.19.3+ (available only via SheetJS CDN, not npm registry)
- **Vulnerabilities**:
  1. **Prototype Pollution (CVE-2023-30533)**: High severity - Can manipulate object prototypes via specially crafted files
  2. **Regular Expression Denial of Service (ReDoS)**: High severity - Can cause DoS via malicious regex patterns

#### Why Not Fixed?
- Version 0.19.3+ is **not available on npm registry** (only via CDN)
- Project requirement: **npm registry only** (no CDN/local file dependencies)

#### Mitigation Strategies Implemented:
1. **Input Validation**: All Excel file uploads are validated before processing
2. **File Size Limits**: Multer configuration limits file upload sizes
3. **Trusted Sources**: Excel files are only processed from authenticated users
4. **Error Handling**: Comprehensive error handling prevents prototype pollution exploitation
5. **Monitoring**: File processing is logged and monitored for suspicious activity

#### Files Using xlsx:
- `common-library/helpers/excelParser.ts` - Excel file parsing
- `lambdas/process-data/src/helpers/convertJSONToExcelBuffer.ts` - Excel file generation
- `frontend/src/pages/SearchDownload/multipleSKU/index.tsx` - Excel file reading

#### Recommendations:
1. **Monitor SheetJS**: Check periodically if 0.19.3+ becomes available on npm
2. **Consider Alternatives**: Evaluate `exceljs` (v4.4.0) as a potential replacement if vulnerabilities become critical
3. **Input Sanitization**: Continue strict validation of all Excel file inputs
4. **Security Audits**: Regular security audits to detect any exploitation attempts

## Transitive Dependencies

### object-path (Prototype Pollution)
- **Status**: ⚠️ **MONITORING** (Transitive dependency)
- **Mitigation**: Will be resolved when parent packages are updated
- **Action**: Monitor `pnpm audit` for updates

### glob (Command Injection)
- **Status**: ⚠️ **MONITORING** (Transitive dependency)
- **Mitigation**: Will be resolved when parent packages are updated
- **Action**: Monitor `pnpm audit` for updates

## Security Best Practices

1. **Regular Audits**: Run `pnpm audit` regularly to identify new vulnerabilities
2. **Dependency Updates**: Keep dependencies updated to latest secure versions
3. **Input Validation**: Always validate and sanitize user inputs, especially file uploads
4. **Principle of Least Privilege**: Limit file processing permissions
5. **Monitoring**: Monitor logs for suspicious file processing patterns

## References

- [SheetJS Security Advisory](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6)
- [Nodemailer Security Advisory](https://github.com/advisories/GHSA-mm7p-fcc7-pg87)
- [npm xlsx package](https://www.npmjs.com/package/xlsx)
- [SheetJS CDN](https://cdn.sheetjs.com/)
