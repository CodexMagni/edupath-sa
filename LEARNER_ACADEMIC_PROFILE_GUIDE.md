# Learner Academic Profile - Implementation Guide

## Overview

This guide documents the enhanced learner academic profile and academic assessment functionality for EduPath SA.

---

## What Was Implemented

### 1. Enhanced Learner Academic Profile (`AcademicProfile.jsx`)

#### Profile Information
- **Personal Information**:
  - Full name with avatar
  - Email address (read-only)
  - Phone number

- **Academic Information**:
  - School name
  - Current grade (Grade 8-12, Matric, etc.)
  - Current education level
  - Province

- **Study Preferences**:
  - Intended study year
  - Preferred provinces (multi-select)
  - Preferred institutions (text input)
  - Preferred qualification types (multi-select)
  - Preferred study modes (Full-time, Part-time, Distance, Blended)

- **Career & Interests**:
  - Career interests
  - Study fields

#### Subject Management
- Add, edit, delete subjects
- Support for 40+ common South African subjects
- Custom subject support
- Mark validation (0-100%)
- Real-time APS calculation

#### Report-Card Integration
- Local OCR (PDF.js + Tesseract.js)
- No external file uploads
- Review and approve marks before saving
- Manual entry fallback

### 2. Improved APS Calculator (`ImprovedApsCalculator.jsx`)

#### Institutional Requirements
- Course requirements are currently hard-coded in this page, separate from the admin catalogue. The Course Matcher reads requirements from the verified catalogue through `match_courses()`; moving this page onto `match_courses()` too would leave one source of truth
- Institution-specific minimum APS
- Subject requirements per course
- Multiple institution support

#### Enhanced Features
- **Indicative APS Calculation**:
  - Best 6 subjects (excluding Life Orientation)
  - Half Life Orientation value (max 2 pts)
  - Clear indication of indicative score

- **Institution Comparison**:
  - Compare against multiple institutions
  - Identify qualifying institutions
  - Show APS gap to minimum requirements

- **Subject Gap Detection**:
  - Identify missing required subjects
  - Highlight areas for improvement
  - Suggest alternative pathways

- **Bursary Matching**:
  - Field-specific bursary recommendations
  - Direct application links
  - Each funding record shows its "last checked" date; confirm current details with the funder

### 3. Academic Overview Dashboard

#### Subject Performance
- **Strongest Subjects**:
  - Top 3 subjects by mark
  - Highlighted with success indicators

- **Areas for Improvement**:
  - Subjects below 50%
  - Actionable improvement suggestions

#### Academic Insights
- Indicative APS score
- Study field interest match
- Qualifying courses breakdown
- Near-miss courses (within 3 APS points)

---

## Files Created

| File | Size | Purpose |
|------|------|---------|
| `src/pages/AcademicProfile.jsx` | 27.2 KB | Enhanced learner profile interface |
| `src/pages/ImprovedApsCalculator.jsx` | 31.5 KB | Institutional APS calculator |

---

## Features Preserved

### Existing Functionality
- ✅ Report-card OCR (PDF.js + Tesseract.js)
- ✅ APS calculator (`aps.js`)
- ✅ Authentication system
- ✅ Profile management
- ✅ Subject saving

### Enhanced Rather Than Replaced
- Report-card autofill still works
- APS calculation improved but uses existing `markToAps` function
- Profile data preserved in database
- Subject management extended, not replaced

---

## Routes Added

| Route | Page | Description |
|-------|------|-------------|
| `/academic-profile` | `AcademicProfile` | Enhanced learner profile |
| `/aps-improved` | `ImprovedApsCalculator` | Institutional APS calculator |

---

## Academic Profile Fields

### Required
- Full name (auto-generated from auth)
- Email (auto-generated from auth)

### Optional but Recommended
- Phone number
- School name
- Current grade
- Current education level
- Province
- Intended study year
- Preferred provinces
- Preferred institutions
- Preferred qualification types
- Preferred study modes
- Career interests
- Study fields

### Subjects
- 40+ pre-listed South African subjects
- Custom subject support
- Mark validation (0-100%)

---

## APS Calculation Methods

### Academic Profile Method
```
APS = Best 6 subjects (excl. LO) + half LO (max 2 pts)
```

### Institutional Requirements
Each course lists:
- Minimum APS across institutions
- Required subjects
- Institution-specific requirements
- Competitive notes

---

## Data Protection

### Learner Access
- ✅ Learners only see their own data
- ✅ Supabase RLS enforced
- ✅ User ID validation on all operations

### Data Storage
- Subjects stored in `student_subjects` table
- Profile data in `profiles` table
- No external processing of sensitive data

---

## Usage Instructions

### Accessing Academic Profile
1. Sign in as a learner
2. Navigate to `/academic-profile`
3. Complete profile information
4. Add subjects and marks
5. View APS calculator

### Using Improved APS Calculator
1. Navigate to `/aps-improved`
2. Enter subjects and marks
3. Click "Calculate APS"
4. Review institutional requirements
5. See qualifying courses
6. Explore bursary options

### Report-Card OCR
1. Click "Upload Report Card"
2. Select PDF or image file
3. Review extracted subjects
4. Correct any errors
5. Review, then save

---

## Subject List

### Core Subjects
- Mathematics, Mathematical Literacy
- English Home/FAL, Afrikaans Home/FAL
- Zulu, Xhosa, Sotho, etc. (all 11 official languages)

### Sciences
- Physical Sciences, Life Sciences
- Agricultural Sciences

### Humanities
- Geography, History
- Economics, Business Studies
- Accounting

### Technology
- Computer Applications Technology
- Information Technology
- Engineering Graphics & Design

### Vocational
- Civil, Electrical, Mechanical Technology
- Consumer Studies, Hospitality Studies

### Arts
- Visual Arts, Music, Dramatic Arts

### Other
- Life Orientation

---

## Validation Rules

### Subject Marks
- Must be 0-100
- Must be a number
- Cannot be negative

### APS Calculation
- Best 6 subjects (excl. LO)
- LO counted at half-value
- Maximum LO contribution: 2 points

---

## Performance

### Local Processing
- All OCR runs on client-side
- No server processing of report cards
- Immediate APS calculation

### Data Loading
- Subjects fetched on mount
- Profile data loaded on mount
- Optimized queries with proper indexing

---

## Future Enhancements

### Planned Features
- [ ] Subject import from previous grades
- [ ] Goal setting for subjects
- [ ] Progress tracking over time
- [ ] Comparison with institution averages
- [ ] Career aptitude tests
- [ ] Study schedule planner

---

## Testing Checklist

### Academic Profile
- [ ] Fill all profile fields
- [ ] Add subjects manually
- [ ] Upload report card
- [ ] Verify marks extracted
- [ ] Save and verify database
- [ ] Check APS calculation

### Improved APS Calculator
- [ ] Enter 3+ subjects
- [ ] Verify APS calculation
- [ ] Check course matches
- [ ] Verify near-miss detection
- [ ] Test bursary filtering
- [ ] Review subject gap warnings

### Data Protection
- [ ] Sign in as student A
- [ ] Verify only student A's data
- [ ] Sign in as student B
- [ ] Verify different data displayed
- [ ] Confirm no data leakage

---

## Troubleshooting

### Issue: "Failed to load subjects"
**Solution**: Check network connection, verify RLS policies

### Issue: "OCR not working"
**Solution**: Ensure PDF.js and Tesseract.js are bundled correctly

### Issue: "APS calculation incorrect"
**Solution**: Verify subject marks are 0-100, check LO handling

---

## Support Resources

- **Profile Component**: `src/pages/AcademicProfile.jsx`
- **APS Calculator**: `src/pages/ImprovedApsCalculator.jsx`
- **APS Logic**: `src/lib/aps.js`
- **Routes**: `src/App.jsx`

---

## Version History

### v1.0 - Current
- Enhanced learner profile
- Improved APS calculator
- Institutional requirements
- Subject management
- Report-card OCR integration
- Bursary matching

### Planned Future Versions
- v1.1 - Subject progress tracking
- v1.2 - Goal setting
- v1.3 - Career aptitude tests
- v1.4 - Study schedule planner

---

*EduPath SA - Your marks. Your options. Your future.*
