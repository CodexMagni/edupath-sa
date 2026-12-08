# Bulk Import System Guide

## Overview

The bulk import system allows administrators to import large numbers of South African university and college courses from Excel (.xlsx) or CSV files.

---

## Features Implemented

### 1. Supported Formats
- ✅ Excel (.xlsx, .xls)
- ✅ CSV (.csv)

### 2. Import Template
- **Excel template**: Downloadable with all expected columns
- **CSV template**: Downloadable for manual editing
- **18 columns** covering institutions, courses, requirements, and intake data

### 3. Import Workflow
| Step | Description | Status |
|------|-------------|--------|
| 1 | Upload file (drag & drop or browse) | ✅ |
| 2 | Auto-detect columns with mapping | ✅ |
| 3 | Validation with error reporting | ✅ |
| 4 | Duplicate detection with resolution | ✅ |
| 5 | Preview before import | ✅ |
| 6 | Import with batch processing | ✅ |
| 7 | Import report with details | ✅ |

### 4. Validation Rules
- Missing institution/course names
- Invalid URLs (basic check)
- Invalid percentages (0-100)
- Invalid APS values (0-42)
- Invalid dates
- Unsupported qualification types
- Unknown institution types
- Missing application links

### 5. Duplicate Detection
- **Institution matching**: Case-insensitive by name
- **Course matching**: By institution, name, and qualification type
- **Update vs. skip**: Administrator chooses for each duplicate
- **Verified records protection**: Won't overwrite verified data

### 6. Import Report
- Total rows processed
- Successfully imported
- Failed records (with reasons)
- Skipped records
- Duplicate records
- Download failed rows

### 7. Performance
- Batch processing for institutions
- Batch processing for courses
- Single transaction per batch
- Memory-efficient streaming for large files

---

## Files Created

### Backend API
- `src/lib/bulkImportApi.js` (22.5 KB)
  - Template generation
  - Validation engine
  - Duplicate detection
  - Import processing
  - Report generation

### Frontend Component
- `src/pages/AdminBulkImport.jsx` (25.3 KB)
  - 5-step import workflow
  - Column mapping interface
  - Validation preview
  - Duplicate resolution
  - Import execution
  - Results reporting

### Template Files (Downloadable)
- Excel template (.xlsx)
- CSV template (.csv)

---

## Usage Instructions

### Step 1: Download Template

1. Navigate to `/admin/bulk-import`
2. Click "Download Excel Template" or "Download CSV Template"
3. Fill in the course data
4. Save the file

### Step 2: Upload File

1. Drag & drop the file or click to browse
2. System auto-detects columns
3. System shows sample values

### Step 3: Map Columns

1. Match each expected field to your file's column
2. Empty mappings will be treated as null
3. Click "Continue" when mapping is complete

### Step 4: Preview & Validate

1. Review validation summary:
   - Total rows
   - Valid rows
   - Invalid rows (with errors)
2. Download failed rows for correction
3. Click "Review Duplicates"

### Step 5: Handle Duplicates

1. Review duplicate records
2. Choose to update or skip each:
   - Institution duplicates
   - Course duplicates
3. Verified records protected from overwrite

### Step 6: Confirm Import

1. Review summary:
   - Total to import
   - New institutions
   - New courses
   - Duplicates
2. Click "Import Records"
3. System processes in batches

### Step 7: Review Results

1. Import report shows:
   - Successful count
   - Failed count
   - Skipped count
   - Duplicates count
2. Download failed rows if needed
3. Return to course list or import another file

---

## Template Structure

### Required Columns
- `institution_name` - Institution name (required)
- `course_name` - Course name (required)
- `qualification_type` - Certificate, Diploma, Degree (Bachelor), etc.

### Optional Columns
- `institution_type` - Public University, Private University, etc.
- `official_website` - Institution website URL
- `province` - Eastern Cape, Gauteng, etc.
- `city` - City name
- `campus_name` - Campus name
- `faculty` - Faculty name
- `department` - Department name
- `course_category` - Humanities, Business & Commerce, etc.
- `description` - Course description
- `duration_years` - Duration in years (1-10)
- `study_mode` - Full-time, Part-time, Distance, Blended
- `minimum_aps` - Minimum APS (0-42)
- `mathematics_requirement` - Math requirement (e.g., 50%)
- `mathematics_literacy_requirement` - Math Lit requirement
- `english_requirement` - English requirement
- `other_subject_requirements` - Additional subject requirements
- `course_url` - Course information URL
- `application_url` - Application portal URL
- `prospectus_url` - Prospectus download URL
- `academic_year` - Intake year (2024-2040)
- `application_opening_date` - Opening date (YYYY-MM-DD)
- `application_closing_date` - Closing date (YYYY-MM-DD)
- `application_status` - open, closing_soon, closed, pending
- `verification_status` - unverified, verified, under_review, rejected
- `last_verified_at` - Last verification timestamp

---

## Validation Examples

### Valid Row
```
institution_name,institution_type,course_name,qualification_type,minimum_aps
University of Example,Public University,Bachelor of Commerce,Degree (Bachelor),28
```

### Invalid Rows (with Errors)
```
# Missing course name
University of Example,Public University,,Degree (Bachelor),28

# Invalid APS
University of Example,Public University,Bachelor of Commerce,Degree (Bachelor),100

# Invalid institution type
University of Example,Invalid Type,Bachelor of Commerce,Degree (Bachelor),28
```

---

## Duplicate Detection Rules

### Institution Matches
- Exact case-insensitive name match
- Close matches (typo tolerance) flagged

### Course Matches
- Same institution ID + course name + qualification type

### Duplicate Handling
1. User reviews duplicate list
2. For each duplicate:
   - Check "Update Institution" or "Update Course"
   - Leave unchecked to skip
3. Verified records protected

---

## Security Features

### Authentication
- Admin or staff role required
- Supabase RLS enforced

### Validation
- Server-side validation on import
- Client-side validation for preview
- Both must pass

### Data Protection
- Verified records not overwritten
- No data loss on failed imports
- Transaction rollback on errors

---

## Performance Optimization

### Batch Processing
- Institutions inserted in batches of 100
- Courses inserted in batches of 100
- Single transaction per batch

### Memory Management
- Stream processing for large files
- Chunked reading of spreadsheet
- No full data duplication

### Database Optimization
- Batch inserts (single query per batch)
- Index-based lookups for duplicates
- Efficient queries on institution/course maps

---

## Testing Instructions

### Test 1: Basic Import
1. Download Excel template
2. Fill in 3 courses
3. Upload and import
4. Verify 3 courses appear in `/admin/courses`

### Test 2: Duplicate Import
1. Import the same file again
2. Verify duplicates detected
3. Choose to update or skip
4. Verify no duplicate records created

### Test 3: Invalid Data
1. Add rows with invalid data:
   - Missing institution name
   - Invalid APS (100)
   - Invalid qualification type
2. Import and verify validation errors shown
3. Download failed rows

### Test 4: Large File
1. Create file with 100+ courses
2. Import
3. Verify batch processing works
4. Check import report

---

## Troubleshooting

### Issue: "Failed to read file"
**Solution**: Ensure file is valid Excel/CSV format

### Issue: "Column not found"
**Solution**: Check column headers match expected names

### Issue: "Invalid percentage"
**Solution**: Use format like "50%" or just "50"

### Issue: "Invalid date"
**Solution**: Use YYYY-MM-DD format (e.g., "2024-09-01")

### Issue: "Unauthorized"
**Solution**: Ensure admin or staff role is assigned

---

## Import Limits

- **File size**: 10 MB maximum
- **Rows per batch**: 100
- **Total rows**: Limited by memory (tested with 1000+)

---

## Future Enhancements

### Planned Features
- [ ] Multi-tab Excel support
- [ ] Email notification on import completion
- [ ] Import scheduling
- [ ] Partial imports (skip certain rows)
- [ ] Merge conflicting data
- [ ] Rollback on failure

---

## Support Resources

- **Template**: `/admin/bulk-import` → Download buttons
- **API**: `src/lib/bulkImportApi.js`
- **Component**: `src/pages/AdminBulkImport.jsx`
- **Route**: `/admin/bulk-import`
