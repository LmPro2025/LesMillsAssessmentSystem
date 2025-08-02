/**
 * Les Mills Assessment System - Complete & Empowering Version
 * מערכת הערכת מדריכים Les Mills - גרסה סופית, מקיפה ומעצימה
 *
 * This script should be installed in the SPREADSHEET that collects all form responses.
 *
 * Version: 5.0 (Final) - Final layout adjustments: Outcome is centered,
 * and the PDF is condensed to two pages for efficiency.
 */

// ====================================================================
// SECTION 1: GLOBAL CONFIGURATION
// ====================================================================

const HEAD_TRAINER_EMAIL = 'batia@lesmills.co.il';
const HEAD_TRAINER_NAME = 'בתיה עזריה';

const PROGRAM_CONFIG = {
  'BODYBALANCE': {
    variations: [
      { no: 1, title: 'TAI CHI PRINCIPLES', valueKey: 'TAI CHI PRINCIPLES', commentKey: 'Comments for 1st variation' },
      { no: 2, title: 'SUN SALUTATIONS VARIATIONS', valueKey: 'SUN SALUTATIONS VARIATIONS', commentKey: 'Comments for 2nd variation' },
      { no: 3, title: 'STANDING STRENGTH VARIATIONS', valueKey: 'STANDING STRENGTH VARIATIONS', commentKey: 'Comments for 3rd variation' },
      { no: 4, title: 'BALANCE PRINCIPLES / VARIATIONS', valueKey: 'BALANCE PRINCIPLES / VARIATIONS', commentKey: 'Comments for 4th variation' },
      { no: 5, title: 'HIP OPENING VARIATIONS', valueKey: 'HIP OPENING VARIATIONS', commentKey: 'Comments for 5th variation' },
      { no: 6, title: 'CORE ABDOMINAL VARIATIONS', valueKey: 'CORE ABDOMINAL VARIATIONS', commentKey: 'Comments for 6th variation' },
      { no: 7, title: 'CORE BACK VARIATIONS', valueKey: 'CORE BACK VARIATIONS', commentKey: 'Comments for 7th variation' },
      { no: 8, title: 'TWISTING PRINCIPLES', valueKey: 'TWISTING PRINCIPLES', commentKey: 'Comments for 8th variation' },
      { no: 9, title: 'FORWARD BENDS/ HAMSTRING VARIATIONS', valueKey: 'FORWARD BENDS/ HAMSTRING VARIATIONS', commentKey: 'Comments for 9th variation' }
    ]
  },
  'BODYATTACK': {
    variations: [
      { no: 1, title: 'BOUNCE/SHUFFLE VARIATIONS', valueKey: 'BOUNCE/SHUFFLE VARIATIONS', commentKey: 'Comments for 1st variation' },
      { no: 2, title: 'HIGH KNEE RUN/ RUN VARIATIONS', valueKey: 'HIGH KNEE RUN/ RUN VARIATIONS', commentKey: 'Comments for 2nd variation' },
      { no: 3, title: 'STEP CURL / STEP TOUCH / GALLOP VARIATIONS', valueKey: 'STEP CURL / STEP TOUCH / GALLOP VARIATIONS', commentKey: 'Comments for 3rd variation' },
      { no: 4, title: 'SINGLE KNEE / SINGLE KICK/SIDE FLICK VARIATIONS', valueKey: 'SINGLE KNEE / SINGLE KICK/SIDE FLICK VARIATIONS', commentKey: 'Comments for 4th variation' },
      { no: 5, title: 'JUMPING JACK VARIATIONS', valueKey: 'JUMPING JACK VARIATIONS', commentKey: 'Comments for 5th variation' },
      { no: 6, title: 'BURPEE VARIATIONS', valueKey: 'BURPEE VARIATIONS', commentKey: 'Comments for 6th variation' },
      { no: 7, title: 'AGILITY RUN VARIATIONS', valueKey: 'AGILITY RUN VARIATIONS', commentKey: 'Comments for 7th variation' },
      { no: 8, title: 'LUNGE VARIATIONS', valueKey: 'LUNGE VARIATIONS', commentKey: 'Comments for 8th variation' },
      { no: 9, title: 'SQUAT JUMP / TUCK JUMP & VARIATIONS', valueKey: 'SQUAT JUMP / TUCK JUMP & VARIATIONS', commentKey: 'Comments for 9th variation' },
      { no: 10, title: 'PLANK / PUSHUP VARIATIONS', valueKey: 'PLANK / PUSHUP VARIATIONS', commentKey: 'Comments for 10th variation' }
    ]
  },
  'DEFAULT': { // Fallback for other programs
    variations: []
  }
};

const HEADER_MAP = {
  'Choreography Scale [Choreography Grade]': 'Choreography Grade',
  'Choreography Comments': 'Choreography Comments',
  'Technique Scale [Technique Grade]': 'Technique Grade',
  'Technique Comments': 'Technique Comments',
  'Coaching Scale [Coaching Grade]': 'Coaching Grade',
  'Coaching Comments': 'Coaching Comments',
  'Connection Scale [Connection Grade]': 'Connection Grade',
  'Connection Comments': 'Connection Comments',
  'Performance Scale [Performance Grade]': 'Performance Grade',
  'Performance Comments': 'Performance Comments',
  '[Outcome]': 'Outcome'
};

// ====================================================================
// UTILITY FUNCTIONS
// ====================================================================

function trackPerformance(functionName, startTime) {
  const duration = Date.now() - startTime;
  console.log(`⏱️ ${functionName} completed in ${duration}ms`);
  if (duration > 5000) {
    console.warn(`⚠️ Performance warning: ${functionName} took ${duration}ms`);
  }
}

// ====================================================================
// SECTION 2: WEBHOOK HANDLER (for AppSheet)
// ====================================================================

function doPost(e) {
  const startTime = Date.now();
  try {
    const data = JSON.parse(e.postData.contents);
    const { firstName, sureName, id: instructorId, trainerNames, TrainersEmailList, FormID: formId } = data;

    if (!firstName || !sureName || !instructorId || !formId) {
      throw new Error("Missing required fields: firstName, sureName, id, or FormID");
    }

    const fullName = `${firstName} ${sureName}`;

    if (!trainerNames || String(trainerNames).trim() === "" || !TrainersEmailList || String(TrainersEmailList).trim() === "") {
      Logger.log(`Warning: Empty trainer data for instructor ${fullName}.`);
      return ContentService.createTextOutput(JSON.stringify({
        success: false, warning: true, message: `No trainer data provided for instructor ${fullName}`
      })).setMimeType(ContentService.MimeType.JSON);
    }

    const emailList = (typeof TrainersEmailList === 'string')
      ? TrainersEmailList.split(',').map(email => email.trim()).filter(Boolean)
      : (Array.isArray(TrainersEmailList) ? TrainersEmailList.filter(Boolean) : []);

    if (emailList.length === 0) {
      throw new Error("TrainersEmailList is not a valid string or array, or is empty.");
    }

    const namesList = (typeof trainerNames === 'string')
      ? trainerNames.split(',').map(name => name.trim()).filter(Boolean)
      : (Array.isArray(trainerNames) ? trainerNames.filter(Boolean) : []);

    if (namesList.length === 0) namesList.push("Trainer/Assessor");

    const prefilledUrl = createPrefilledForm(formId, instructorId, fullName, namesList);

    const emailResults = [];
    for (let i = 0; i < emailList.length; i++) {
      const email = emailList[i];
      const trainerName = namesList[i] || null;
      try {
        sendPrefilledFormEmail(email, fullName, prefilledUrl, trainerName);
        emailResults.push({ email: email, status: "sent" });
      } catch (emailError) {
        Logger.log(`Failed to send email to ${email}: ${emailError.toString()}`);
        emailResults.push({ email: email, status: "failed", error: emailError.toString() });
      }
    }

    trackPerformance('doPost', startTime);

    return ContentService.createTextOutput(JSON.stringify({
      success: true, message: "Prefilled forms sent successfully", instructorName: fullName, formUrl: prefilledUrl, emailResults
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    Logger.log("Error in doPost: " + error.toString());
    trackPerformance('doPost (with error)', startTime);
    return ContentService.createTextOutput(JSON.stringify({
      success: false, error: error.toString(), receivedData: e.postData ? e.postData.contents : "No data received"
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function createPrefilledForm(formId, instructorId, instructorName, trainerNames) {
  try {
    const form = FormApp.openById(formId);
    const items = form.getItems();
    const formResponse = form.createResponse();

    items.forEach(item => {
      const title = item.getTitle();
      switch (title) {
        case "Instructor ID":
          if (item.getType() === FormApp.ItemType.TEXT) {
            formResponse.withItemResponse(item.asTextItem().createResponse(instructorId.toString()));
          }
          break;
        case "Instructor Name":
          if (item.getType() === FormApp.ItemType.TEXT) {
            formResponse.withItemResponse(item.asTextItem().createResponse(instructorName));
          }
          break;
        case "Trainer/Assessor Name":
          if (item.getType() === FormApp.ItemType.LIST) {
            const firstTrainer = trainerNames[0] || "";
            if (firstTrainer) formResponse.withItemResponse(item.asListItem().createResponse(firstTrainer));
          } else if (item.getType() === FormApp.ItemType.TEXT) {
            formResponse.withItemResponse(item.asTextItem().createResponse(trainerNames.join(", ")));
          }
          break;
      }
    });
    return formResponse.toPrefilledUrl();
  } catch (error) {
    Logger.log(`Error creating prefilled form for formId ${formId}: ${error.toString()}`);
    throw error;
  }
}

function sendPrefilledFormEmail(email, instructorName, formUrl, trainerName) {
  const subject = `נדרשת פעולתך: מילוי משוב למדריך/ה ${instructorName}`;
  const greetingName = trainerName || "מאמן/ה יקר/ה";

  const htmlBody = `
    <!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
     body{margin:0;padding:0;background-color:#f4f4f4;font-family:Arial,sans-serif; text-align:right;}
     .container{direction:rtl;max-width:600px;margin:20px auto;background-color:#fff;border-radius:12px;overflow:hidden;border:1px solid #ddd}
     .header{background-color:#002346;padding:20px;text-align:center;color:#fff}
     .header h1{margin:0;font-size:28px}
     .content{padding:30px;text-align:right;color:#333;line-height:1.7}
     .content h2{color:#002346;font-size:24px}
     .button-container{text-align:center;margin:30px 0}
     .button{background-color:#FF6B35;color:#fff;padding:15px 30px;text-decoration:none;border-radius:8px;font-size:18px;font-weight:700;display:inline-block}
     .footer{font-size:12px;color:#777;text-align:center;padding:20px;background-color:#f8f8f8}
     @media (max-width:600px){.container{width:100%!important;margin:0;border-radius:0;border:none}.content{padding:20px}}
    </style></head><body>
    <div class="container"><div class="header"><h1>לס מילס ישראל</h1></div>
    <div class="content"><h2>שלום ${greetingName},</h2>
    <p>התבקשת למלא משוב הערכה עבור המדריך/ה: <strong>${instructorName}</strong>.</p>
    <p>כדי לגשת לטופס ההערכה, יש ללחוץ על הכפתור למטה. פרטי המדריך/ה כבר הוזנו מראש לנוחיותך.</p>
    <div class="button-container"><a href="${formUrl}" target="_blank" class="button">למילוי טופס ההערכה</a></div></div>
    <div class="footer"><p>תודה על שיתוף הפעולה,<br>צוות ההערכה של Les Mills</p></div></div>
    </body></html>`;

  const plainBody = `שלום ${greetingName},\n\nהתבקשת למלא משוב הערכה עבור המדריך/ה: ${instructorName}.\n\nכדי לגשת לטופס, אנא העתק והדבק את הקישור הבא בדפדפן:\n${formUrl}\n\nתודה,\nצוות ההערכה של Les Mills`;

  MailApp.sendEmail({ to: email, subject: subject, body: plainBody, htmlBody: htmlBody });
}


// ====================================================================
// SECTION 3: TRIGGERS & CORE PROCESSING (onFormSubmit, onEdit)
// ====================================================================

function setupTriggers() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ScriptApp.getProjectTriggers().forEach(trigger => ScriptApp.deleteTrigger(trigger));

    ScriptApp.newTrigger('onFormSubmitHandler')
      .forSpreadsheet(ss)
      .onFormSubmit()
      .create();

    ScriptApp.newTrigger('onEditHandler')
      .forSpreadsheet(ss)
      .onEdit()
      .create();

    console.log('✅ Triggers for onFormSubmit and onEdit have been set up successfully.');
  } catch (error) {
    console.error('Error in setupTriggers:', error.toString());
    throw error;
  }
}

function waitForResponseId(sheet, row) {
  try {
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const responseIdColIndex = headers.indexOf('Response_ID');

    if (responseIdColIndex === -1) {
      console.error(`waitForResponseId Error: 'Response_ID' column not found in sheet: ${sheet.getName()}.`);
      return false;
    }

    const responseIdCell = sheet.getRange(row, responseIdColIndex + 1);

    for (let i = 0; i < 7; i++) {
      SpreadsheetApp.flush();
      const responseId = responseIdCell.getValue();
      if (responseId && String(responseId).trim() !== '') {
        console.log(`✅ Response_ID found after ${i + 1} second(s).`);
        return true;
      }
      Utilities.sleep(1000);
    }

    console.error(`waitForResponseId Error: Timed out waiting for Response_ID in row ${row}.`);
    return false;
  } catch (error) {
    console.error('Error in waitForResponseId:', error.toString());
    return false;
  }
}

function onFormSubmitHandler(e) {
  const startTime = Date.now();
  try {
    if (!e || !e.range) return;
    const sheet = e.range.getSheet();
    const sheetName = sheet.getName();
    const rowNumber = e.range.getRow();
    const validPrograms = ['BODYATTACK', 'BODYCOMBAT', 'BODYPUMP', 'BODYBALANCE', 'GRIT_CARDIO'];

    if (validPrograms.includes(sheetName)) {
      console.log(`📝 New submission detected in ${sheetName}, row ${rowNumber}. Waiting for Response_ID...`);

      const isReady = waitForResponseId(sheet, rowNumber);
      if (!isReady) {
        console.log("Process halted because Response_ID was not found in time.");
        trackPerformance('onFormSubmitHandler (halted)', startTime);
        return;
      }

      const updatedRange = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn());
      const assessmentRow = processSingleRow(updatedRange);

      validateAllAssessmentRows();

      try {
        console.log('Attempting to send PDF summary for new submission...');
        
        const namedValues = {};
        const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
        const updatedValues = updatedRange.getValues()[0]; 
        headers.forEach((header, i) => {
          namedValues[normalizeHeader(header)] = [updatedValues[i]];
        });

        let rejectsString = '';
        if (assessmentRow) {
          const assessmentSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('ASSESSMENT');
          const assessmentHeaders = assessmentSheet.getRange(1, 1, 1, assessmentSheet.getLastColumn()).getValues()[0];
          const rejectsColIndex = assessmentHeaders.indexOf('rejects');
          if (rejectsColIndex !== -1) {
            rejectsString = assessmentSheet.getRange(assessmentRow, rejectsColIndex + 1).getValue();
          }
        }
        
        sendPdfSummaryToManager({ namedValues }, sheetName, false, rejectsString);
      } catch (pdfError) {
        console.error(`Failed to send PDF summary. Error: ${pdfError.toString()}`);
      }
    }
    trackPerformance('onFormSubmitHandler', startTime);
  } catch (error) {
    console.error(`Error in onFormSubmitHandler trigger: ${error.stack}`);
    trackPerformance('onFormSubmitHandler (with error)', startTime);
  }
}

function onEditHandler(e) {
  const startTime = Date.now();
  try {
    if (!e || !e.range) return;
    const sheet = e.range.getSheet();
    const sheetName = sheet.getName();
    const validPrograms = ['BODYATTACK', 'BODYCOMBAT', 'BODYPUMP', 'BODYBALANCE', 'GRIT_CARDIO'];

    if (validPrograms.includes(sheetName)) {
      console.log(`✏️ Edit detected in ${sheetName}. Processing...`);

      const assessmentRow = processSingleRow(e.range);
      validateAllAssessmentRows();

      try {
        const editedRow = e.range.getRow();
        if (editedRow > 1) {
          console.log(`Attempting to send updated PDF for edited row ${editedRow}...`);
          const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
          const rowData = sheet.getRange(editedRow, 1, 1, sheet.getLastColumn()).getValues()[0];

          const namedValues = {};
          headers.forEach((header, i) => {
            namedValues[normalizeHeader(header)] = [rowData[i]];
          });

          if (!namedValues['Timestamp']) {
            namedValues['Timestamp'] = [new Date()];
          }
          
          let rejectsString = '';
          if (assessmentRow) {
            const assessmentSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('ASSESSMENT');
            const assessmentHeaders = assessmentSheet.getRange(1, 1, 1, assessmentSheet.getLastColumn()).getValues()[0];
            const rejectsColIndex = assessmentHeaders.indexOf('rejects');
            if (rejectsColIndex !== -1) {
              rejectsString = assessmentSheet.getRange(assessmentRow, rejectsColIndex + 1).getValue();
            }
          }

          sendPdfSummaryToManager({ namedValues }, sheetName, true, rejectsString);
        }
      } catch (pdfError) {
        console.error(`Failed to send updated PDF summary on edit. Error: ${pdfError.toString()}`);
      }
    } else if (sheetName === 'ASSESSMENT') {
      console.log(`✏️ Edit detected in central ASSESSMENT table. Re-validating...`);
      validateAllAssessmentRows();
    }
    trackPerformance('onEditHandler', startTime);
  } catch (error) {
    console.error('Error in onEditHandler trigger:', error.stack);
    trackPerformance('onEditHandler (with error)', startTime);
  }
}


// ====================================================================
// SECTION 4: DATA MERGING & FORMATTING
// ====================================================================

function processSingleRow(range) {
  const startTime = Date.now();
  try {
    const sheet = range.getSheet();
    const programName = sheet.getName();
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    let mergedSheet = spreadsheet.getSheetByName('ASSESSMENT');
    if (!mergedSheet) {
      mergedSheet = createMergedSheet(spreadsheet);
    }

    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const rowData = range.getValues()[0];

    const standardRow = mapRowToStandardFormat(rowData, headers, programName);
    if (!standardRow) {
      console.error(`Could not process row ${range.getRow()} because it could not be mapped to the standard format.`);
      return null;
    }
    const recordId = standardRow[0];

    const existingIds = getExistingIds(mergedSheet);

    if (existingIds[recordId]) {
      const targetRow = existingIds[recordId];
      mergedSheet.getRange(targetRow, 1, 1, standardRow.length).setValues([standardRow]);
      console.log(`✅ Efficiently updated record ${recordId} in ASSESSMENT sheet.`);
      trackPerformance('processSingleRow', startTime);
      return targetRow;
    } else {
      mergedSheet.appendRow(standardRow);
      console.log(`✅ Efficiently added new record ${recordId} to ASSESSMENT sheet.`);
      trackPerformance('processSingleRow', startTime);
      return mergedSheet.getLastRow();
    }
  } catch (error) {
    console.error('Error in processSingleRow:', error.toString());
    trackPerformance('processSingleRow (with error)', startTime);
    return null;
  }
}

function getExistingIds(sheet) {
  try {
    if (sheet.getLastRow() < 2) return {};
    const idRange = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1);
    const ids = idRange.getValues();
    const idMap = {};
    ids.forEach((id, index) => {
      if (id[0]) {
        idMap[id[0]] = index + 2;
      }
    });
    return idMap;
  } catch (error) {
    console.error('Error in getExistingIds:', error.toString());
    return {};
  }
}

function createMergedSheet(spreadsheet) {
  try {
    console.log('📝 Creating central ASSESSMENT table...');
    const sheet = spreadsheet.insertSheet('ASSESSMENT');
    const headers = [
      'submission_id', 'timestamp', 'program_name', 'assessment_type', 'instructor_id', 'instructor_name', 'trainer_name',
      'release_number', 'tracks_reviewed', 'choreography_grade', 'choreography_comments', 'technique_grade', 'technique_comments',
      'coaching_grade', 'coaching_comments', 'connection_grade', 'connection_comments', 'performance_grade', 'performance_comments',
      'final_outcome', 'strengths', 'development_plan', 'var1', 'var1_comments', 'var2', 'var2_comments', 'var3', 'var3_comments',
      'var4', 'var4_comments', 'var5', 'var5_comments', 'var6', 'var6_comments', 'var7', 'var7_comments', 'var8', 'var8_comments',
      'var9', 'var9_comments', 'var10', 'var10_comments', 'source_sheet', 'created_date', 'last_updated', 'valid', 'rejects'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground('#4285f4').setFontColor('white').setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    sheet.setColumnWidths(1, headers.length, 120);
    sheet.setFrozenRows(1);
    console.log('✅ Central assessment table created.');
    return sheet;
  } catch (error) {
    console.error('Error in createMergedSheet:', error.toString());
    throw error;
  }
}

function mapRowToStandardFormat(row, headers, programName) {
  try {
    const rowData = {};
    headers.forEach((header, i) => {
      rowData[normalizeHeader(header)] = row[i];
    });

    const get = (key, defaultValue = '') => rowData[key] || defaultValue;

    const timestamp = get('Timestamp', new Date());
    const assessmentType = get('Assessment Type', 'Initial Training');
    const responseId = get('Response_ID');

    if (!responseId) {
      console.error("Cannot map row to standard format: Response_ID is missing.");
      return null;
    }

    const submissionId = `${programName.substring(0, 4).toUpperCase()}_${get('Instructor ID')}_${responseId}`;

    const standardRow = new Array(47).fill('');

    standardRow[0] = submissionId;
    standardRow[1] = timestamp;
    standardRow[2] = programName;
    standardRow[3] = assessmentType;
    standardRow[4] = get('Instructor ID');
    standardRow[5] = get('Instructor Name');
    standardRow[6] = get('Trainer/Assessor Name');
    standardRow[7] = get('Release number');
    standardRow[8] = get('Track(s)');
    standardRow[9] = get('Choreography Grade');
    standardRow[10] = get('Choreography Comments');
    standardRow[11] = get('Technique Grade');
    standardRow[12] = get('Technique Comments');
    standardRow[13] = get('Coaching Grade');
    standardRow[14] = get('Coaching Comments');
    standardRow[15] = get('Connection Grade');
    standardRow[16] = get('Connection Comments');
    standardRow[17] = get('Performance Grade');
    standardRow[18] = get('Performance Comments');
    standardRow[19] = get('Outcome');
    standardRow[20] = get('Strength(s)');
    standardRow[21] = get('Development Plan');

    const programVariations = (PROGRAM_CONFIG[programName] || PROGRAM_CONFIG['DEFAULT']).variations;
    programVariations.forEach((variation, i) => {
      if (i < 10) {
        standardRow[22 + (i * 2)] = convertTechniqueValue(get(variation.valueKey));
        standardRow[23 + (i * 2)] = get(variation.commentKey);
      }
    });

    standardRow[42] = programName;
    standardRow[43] = new Date();
    standardRow[44] = new Date();

    return standardRow;
  } catch (error) {
    console.error('Error in mapRowToStandardFormat:', error.toString());
    return null;
  }
}

function normalizeHeader(header) {
  if (!header) return '';
  const trimmedHeader = String(header).trim();
  return HEADER_MAP[trimmedHeader] || trimmedHeader;
}


// ====================================================================
// SECTION 5: VALIDATION SYSTEM
// ====================================================================

function validateAllAssessmentRows() {
  const startTime = Date.now();
  try {
    console.log('🔍 Starting comprehensive validation...');
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('ASSESSMENT');
    if (!sheet || sheet.getLastRow() < 2) {
      console.log('No data to validate in ASSESSMENT sheet.');
      return;
    }

    const dataRange = sheet.getRange(2, 1, sheet.getLastRow() - 1, 47);
    const data = dataRange.getValues();

    const results = data.map((row, index) => {
      const validation = validateSingleRow(row);
      if (!validation.isValid) {
        console.log(`Row ${index + 2}: ❌ ${validation.faults}`);
      }
      return validation;
    });

    if (results.length > 0) {
      const validResults = results.map(r => [r.isValid]);
      const rejectResults = results.map(r => [r.faults || '']);
      sheet.getRange(2, 46, results.length, 1).setValues(validResults);
      sheet.getRange(2, 47, results.length, 1).setValues(rejectResults);
    }

    const validCount = results.filter(r => r.isValid).length;
    console.log(`✅ Validation completed: ${validCount} valid, ${results.length - validCount} invalid records.`);
    trackPerformance('validateAllAssessmentRows', startTime);
  } catch (error) {
    console.error('Error in validateAllAssessmentRows:', error.toString());
    trackPerformance('validateAllAssessmentRows (with error)', startTime);
  }
}

function validateSingleRow(rowData) {
  try {
    const faults = [];
    const assessment = extractAssessmentData(rowData);

    if (!assessment.type || (assessment.type !== 'Initial Training' && assessment.type !== 'Certification')) {
      faults.push('Invalid Assessment Type - must be Initial Training or Certification');
      return { isValid: false, faults: faults.join('; ') };
    }

    validateComments(assessment, faults);

    if (assessment.type === 'Initial Training') {
      validateIT(assessment, faults);
    } else {
      validateCertification(assessment, faults);
    }

    return { isValid: faults.length === 0, faults: faults.length > 0 ? faults.join('; ') : '' };
  } catch (error) {
    console.error('Error in validateSingleRow:', error.toString());
    return { isValid: false, faults: 'Validation error: ' + error.toString() };
  }
}

function extractAssessmentData(row) {
  return {
    type: row[3],
    outcome: row[19],
    grades: {
      choreography: parseGrade(row[9]),
      technique: parseGrade(row[11]),
      coaching: parseGrade(row[13]),
      connection: parseGrade(row[15]),
      performance: parseGrade(row[17])
    },
    comments: {
      choreography: row[10] || '',
      technique: row[12] || '',
      coaching: row[14] || '',
      connection: row[16] || '',
      performance: row[18] || ''
    },
    techniques: extractTechniques(row)
  };
}

function extractTechniques(row) {
  const techniques = [];
  for (let i = 0; i < 10; i++) {
    const techniqueValue = row[22 + (i * 2)];
    if (techniqueValue === true || techniqueValue === false) {
      techniques.push(techniqueValue);
    }
  }
  return techniques;
}

function convertTechniqueValue(value) {
  if (typeof value === 'boolean') return value;
  if (value === null || value === undefined) return null;
  const valueStr = String(value).trim().toLowerCase();
  if (valueStr === '') return null;
  return valueStr.includes('position') || valueStr.includes('execution') || valueStr.includes('✓') || valueStr.includes('√');
}

function validateComments(assessment, faults) {
  const { grades, comments, type } = assessment;

  Object.keys(grades).forEach(key => {
    if (type === 'Initial Training' && (key === 'connection' || key === 'performance')) {
      return;
    }
    if (grades[key] === 'N/A' && (!comments[key] || comments[key].trim() === '')) {
      faults.push(`${key.charAt(0).toUpperCase() + key.slice(1)} N/A requires explanation in comments`);
    }
  });
}

function validateIT(assessment, faults) {
  const { grades, outcome, techniques } = assessment;
  if (grades.choreography !== 1) faults.push('IT: Choreography must be Grade 1');
  if (grades.technique !== 1) faults.push('IT: Technique must be Grade 1');
  if (grades.coaching !== 1) faults.push('IT: Coaching must be Grade 1');
  if (grades.connection !== 'N/A' && grades.connection !== 1) faults.push('IT: Connection must be Grade 1 or N/A');
  if (grades.performance !== 'N/A' && grades.performance !== 1) faults.push('IT: Performance must be Grade 1 or N/A');

  const expectedOutcome = calculateITOutcome(grades, techniques);
  if (outcome !== expectedOutcome) faults.push(`IT: Expected outcome '${expectedOutcome}' but got '${outcome}'`);

  const techniquePercent = calculateTechniquePercentage(techniques);
  if (grades.technique === 1 && techniquePercent < 50) faults.push(`IT: Grade 1 requires minimum 50% techniques, got ${techniquePercent}%`);
}

function validateCertification(assessment, faults) {
  const { grades, outcome, techniques } = assessment;
  const numericGrades = Object.values(grades).filter(g => typeof g === 'number');
  if (numericGrades.length < 5) {
    faults.push('Cert: All 5 Key Elements must have a numeric grade (1-3)');
    return;
  }

  numericGrades.forEach(grade => {
    if (grade < 1 || grade > 3) faults.push('Cert: All grades must be between 1 and 3');
  });

  const expectedLevel = calculateCertificationLevel(grades);
  const expectedOutcome = (expectedLevel === 'Send New Video') ? 'Send New Video' : `Level ${expectedLevel} Certification`;
  if (outcome !== expectedOutcome) faults.push(`Cert: Expected outcome '${expectedOutcome}' but got '${outcome}'`);

  const techniquePercent = calculateTechniquePercentage(techniques);
  if (grades.technique >= 1 && techniquePercent < 70) faults.push(`Cert: Grade 1+ requires minimum 70% techniques, got ${techniquePercent}%`);
  if (grades.technique >= 2 && techniquePercent < 80) faults.push(`Cert: Grade 2+ requires minimum 80% techniques, got ${techniquePercent}%`);
  if (grades.technique >= 3 && techniquePercent < 100) faults.push(`Cert: Grade 3 requires 100% techniques, got ${techniquePercent}%`);
}

function calculateITOutcome(grades, techniques) {
  const hasAllRequired = grades.choreography === 1 && grades.technique === 1 && grades.coaching === 1;
  const hasSufficientTechniques = calculateTechniquePercentage(techniques) >= 50;
  return (hasAllRequired && hasSufficientTechniques) ? 'Pass' : 'Pass Pending';
}

function calculateCertificationLevel(grades) {
  const { choreography, technique, coaching, connection, performance } = grades;
  if (choreography < 1 || technique < 1 || coaching < 1 || connection < 1 || performance < 1) return 'Send New Video';

  const allGrades = [choreography, technique, coaching, connection, performance];
  const grade2Count = allGrades.filter(g => g === 2).length;
  const grade3Count = allGrades.filter(g => g === 3).length;

  if (grade3Count >= 3) return Math.min(6 + (grade3Count - 3), 10);
  if (choreography === 2 && grade3Count >= 2) return 5;
  if (choreography === 2 && (grade2Count + grade3Count >= 3)) return 4;
  if (choreography === 2 && (grade2Count + grade3Count >= 2)) return 3;
  if (choreography === 2 && technique === 1 && coaching === 1) return 2;
  if (allGrades.every(g => g === 1)) return 1;

  return 'Send New Video';
}

function calculateTechniquePercentage(techniques) {
  const totalTechniques = techniques.length;
  if (totalTechniques === 0) return 100;
  const passedTechniques = techniques.filter(tech => tech === true).length;
  return Math.round((passedTechniques / totalTechniques) * 100);
}

function parseGrade(grade) {
  if (grade === null || grade === undefined) return null;
  const gradeStr = String(grade).trim();
  if (gradeStr.toUpperCase() === 'N/A' || gradeStr === '') return 'N/A';
  const num = parseInt(gradeStr, 10);
  return isNaN(num) ? null : num;
}


// ====================================================================
// SECTION 6: PDF SUMMARY GENERATION & SENDING
// ====================================================================

function sendPdfSummaryToManager(e, formTitle, isUpdate, rejectsString = '') {
  const startTime = Date.now();
  try {
    if (!e || !e.namedValues) {
      console.error('No event data provided for PDF generation.');
      return;
    }

    const namedValues = e.namedValues;
    const getValue = (key) => (namedValues[key] && namedValues[key][0]) ? String(namedValues[key][0]).trim() : "-";

    const instructorName = getValue('Instructor Name');
    const trainerName = getValue('Trainer/Assessor Name');
    const submissionDate = new Date(getValue('Timestamp', new Date())).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' });

    const keyElements = [
      { title: 'כוריאוגרפיה', gradeKey: 'Choreography Grade', commentKey: 'Choreography Comments' },
      { title: 'טכניקה', gradeKey: 'Technique Grade', commentKey: 'Technique Comments' },
      { title: 'הדרכה (Coaching)', gradeKey: 'Coaching Grade', commentKey: 'Coaching Comments' },
      { title: 'חיבור (Connection)', gradeKey: 'Connection Grade', commentKey: 'Connection Comments' },
      { title: 'ביצוע (Performance)', gradeKey: 'Performance Grade', commentKey: 'Performance Comments' }
    ];

    const programConfig = PROGRAM_CONFIG[formTitle] || { variations: [] };
    const techniqueVariations = programConfig.variations;

    const createGradeIndicator = (grade) => {
      const gradeStr = String(grade).trim().toUpperCase();
      let className = 'grade-na';
      if (gradeStr === '3') className = 'grade-3';
      else if (gradeStr === '2') className = 'grade-2';
      else if (gradeStr === '1') className = 'grade-1';
      return `<div class="grade-indicator ${className}">${gradeStr}</div>`;
    };

    let htmlContent = `
      <!DOCTYPE html><html lang="he"><head><meta charset="UTF-8">
      <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
      <style>
        body{font-family:'Rubik',Arial,sans-serif;direction:rtl;text-align:right;background-color:#fff;margin:0;}
        .page-break-after{page-break-after:always}
        .ltr-text{direction:ltr;text-align:left}
        .container{max-width:850px;margin:0 auto;padding:15px;}
        .header{text-align:right;border-bottom:4px solid #002346;padding-bottom:20px;margin-bottom:20px}
        .header h1{color:#002346;margin:0;font-size:28px;font-weight:700}
        .header p{color:#FF6B35;margin:5px 0 0;font-size:20px;font-weight:500}
        .section-title{background-color:#002346;color:#fff;padding:10px 15px;font-size:16px;font-weight:700;margin-top:20px;margin-bottom:15px;border-radius:6px}
        .details-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:15px;margin-bottom:20px;font-size:15px}
        .details-grid div{background-color:#f8f9fa;padding:12px;border-right:4px solid #FF6B35;border-radius:5px}
        .details-grid strong{color:#343a40;margin-left:8px}
        .final-outcome{background-color:#e9ecef;padding:20px;border-radius:6px;text-align:center;margin-bottom:20px}
        .final-outcome h4{margin:0 0 10px 0;color:#495057}
        .final-outcome p{margin:0;font-size:22px;font-weight:700;color:#002346}
        .key-elements-table,.tech-table{width:100%;border-collapse:collapse;font-size:15px}
        .key-elements-table th,.key-elements-table td,.tech-table th,.tech-table td{border:1px solid #dee2e6;padding:12px 15px;text-align:right;vertical-align:top}
        .key-elements-table thead th,.tech-table thead th{background-color:#f8f9fa;font-weight:700;color:#495057}
        .key-elements-table tbody tr:nth-child(even),.tech-table tbody tr:nth-child(even){background-color:#f8f9fa}
        .grade-indicator{display:flex;justify-content:center;align-items:center;width:35px;height:35px;border-radius:50%;color:#fff;font-weight:700;font-size:16px;margin:0 auto}
        .grade-3{background-color:#28a745}.grade-2{background-color:#007bff}.grade-1{background-color:#FFA500}.grade-na{background-color:#6c757d}
        .comment{color:#495057;white-space:pre-wrap;line-height:1.6}
        .qualitative-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:15px}
        .qualitative-section{background-color:#f8f9fa;padding:20px;border-radius:6px;border-top:4px solid #0056b3}
        .qualitative-section h4{margin-top:0;margin-bottom:10px;font-size:16px;color:#002346}
        .qualitative-section p{margin:0;white-space:pre-wrap;line-height:1.6}
        .check{color:#28a745;font-weight:700;font-size:20px}
        .growth-opportunity{color:#FFC107;font-weight:700;font-size:20px}
        .tech-table .center{text-align:center}
      </style></head><body>
      <div class="container">
        <header class="header">
          <div class="titles"><h1>סיכום הערכת מדריך/ה</h1><p>${formTitle}</p></div>
        </header>

        <section class="page-break-after">
          <div class="details-grid">
            <div><strong>שם המדריך/ה:</strong> ${instructorName}</div><div><strong>שם המעריך/ה:</strong> ${trainerName}</div>
            <div><strong>מספר ריליס:</strong> <span class="ltr-text">${getValue('Release number')}</span></div><div><strong>טרקים שנצפו:</strong> <span class="ltr-text">${getValue('Track(s)')}</span></div>
            <div><strong>סוג הערכה:</strong> <span class="ltr-text">${getValue('Assessment Type')}</span></div><div><strong>תאריך:</strong> ${submissionDate}</div>
          </div>
          <div class="final-outcome"><h4 class="ltr-text">Final Outcome</h4><p class="ltr-text" style="text-align: center;">${getValue('Outcome')}</p></div>
          <div class="section-title">ציוני 5 מרכיבי המפתח</div>
          <table class="key-elements-table"><thead><tr><th style="width:20%">מרכיב מפתח</th><th style="width:10%;text-align:center">ציון</th><th>הערות</th></tr></thead><tbody>`;
    keyElements.forEach(el => {
      const grade = getValue(el.gradeKey);
      htmlContent += `<tr><td><strong>${el.title}</strong></td><td>${createGradeIndicator(grade)}</td><td class="comment">${getValue(el.commentKey)}</td></tr>`;
    });
    htmlContent += `</tbody></table></section>

        <section>
          <div class="section-title">חוזקות, מטרות ותכנית פיתוח</div>
          <div class="qualitative-grid">
            <div class="qualitative-section"><h4 class="ltr-text">Strength(s)</h4><p>${getValue('Strength(s)')}</p></div>
            <div class="qualitative-section"><h4 class="ltr-text">Development Plan</h4><p>${getValue('Development Plan')}</p></div>
          </div>`;
          
    if (techniqueVariations.length > 0) {
      htmlContent += `<div class="section-title">טופס פיתוח טכניקה</div><table class="tech-table">
        <thead><tr><th style="width:5%">#</th><th>וריאציה</th><th class="center ltr-text" style="width:10%">Position</th><th class="center ltr-text" style="width:10%">Execution</th><th>הערות</th></tr></thead><tbody>`;
      techniqueVariations.forEach(v => {
        const value = getValue(v.valueKey).toLowerCase();
        const posCheck = value.includes('position') ? '<span class="check">✔</span>' : '<span class="growth-opportunity">💡</span>';
        const execCheck = value.includes('execution') ? '<span class="check">✔</span>' : '<span class="growth-opportunity">💡</span>';
        htmlContent += `<tr><td>${v.no}</td><td><strong class="ltr-text">${v.title}</strong></td><td class="center">${posCheck}</td><td class="center">${execCheck}</td><td class="comment">${getValue(v.commentKey)}</td></tr>`;
      });
      htmlContent += `</tbody></table>`;
    }
    htmlContent += `</section></div></body></html>`;

    const pdfBlob = Utilities.newBlob(htmlContent, MimeType.HTML, `סיכום הערכה - ${instructorName}.html`).getAs(MimeType.PDF);
    pdfBlob.setName(`${isUpdate ? 'עדכון' : 'הערכה'} - ${instructorName} - ${new Date().toISOString().split('T')[0]}.pdf`);

    // Empowering email content
    const subject = `🌟 ${isUpdate ? 'עדכון משוב' : 'משוב חדש'} עבור ${instructorName}`;

    const outcome = getValue('Outcome');
    const encouragingMessage = getEncouragingMessage(outcome);
    
    let validationHtml = '';
    if (rejectsString && rejectsString.trim() !== '') {
      const rejectList = rejectsString.split(';').map(r => r.trim()).filter(Boolean);
      if (rejectList.length > 0) {
        validationHtml += '<div class="validation-box">';
        validationHtml += '<strong>⚠️ הערות ולידציה אוטומטיות:</strong><ul>';
        rejectList.forEach(reject => {
          validationHtml += `<li>${reject}</li>`;
        });
        validationHtml += '</ul></div>';
      }
    }

    const body = `
      <!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8">
      <style>
        body{font-family:Arial,sans-serif;background-color:#f0f2f5;margin:0;padding:0; text-align:right;}
        .email-container{max-width:600px;margin:20px auto;background-color:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.1); direction:rtl;}
        .email-header{background:linear-gradient(135deg,#002346 0%,#004b8d 100%);padding:30px;text-align:center;color:#fff}
        .email-header h1{margin:0;font-size:26px;font-weight:300}
        .email-header .emoji{font-size:40px;margin-bottom:10px}
        .email-content{padding:30px;color:#333}
        .greeting{font-size:20px;color:#002346;margin-bottom:20px}
        .info-cards{display:flex;flex-wrap:wrap;gap:15px;margin:20px 0}
        .info-card{flex:1;min-width:200px;background-color:#f8f9fa;padding:15px;border-radius:8px;border-right:4px solid #FF6B35}
        .info-card strong{color:#002346}
        .message-box{background-color:#e8f4fd;padding:20px;border-radius:8px;margin:20px 0;border-right:4px solid #007bff}
        .validation-box{background-color:#fffbe6;padding:15px;border-radius:8px;margin:20px 0;border-right:4px solid #ffc107;text-align:right;}
        .validation-box ul{margin:10px 0 0 0;padding-right:20px;}
        .footer{background-color:#f8f9fa;padding:20px;text-align:center;color:#666;font-size:14px}
        .footer .quote{font-style:italic;margin-top:10px;color:#002346}
      </style></head><body>
      <div class="email-container">
        <div class="email-header">
          <div class="emoji">💪</div>
          <h1>משוב הערכה חדש הגיע!</h1>
        </div>
        <div class="email-content">
          <div class="greeting">היי ${HEAD_TRAINER_NAME}, מה שלומך? 😊</div>
          <p>קיבלנו עכשיו משוב ${isUpdate ? 'מעודכן' : 'חדש ומרתק'} מ<strong>${trainerName}</strong> על המדריך/ה <strong>${instructorName}</strong>.</p>
          
          <div class="info-cards">
            <div class="info-card"><strong>📊 תוכנית:</strong> ${formTitle}</div>
            <div class="info-card"><strong>📅 תאריך:</strong> ${submissionDate}</div>
            <div class="info-card"><strong>🎯 תוצאה:</strong> ${outcome}</div>
          </div>
          
          ${validationHtml}

          <div class="message-box">
            <strong>💡 ${encouragingMessage.title}</strong><br>
            ${encouragingMessage.message}
          </div>
          
          <p>מצורף סיכום מפורט של ההערכה שמדגיש את החוזקות ואת ההזדמנויות להתפתחות.</p>
        </div>
        <div class="footer">
          <p>בהצלחה בהמשך המסע! 🚀</p>
          <p class="quote">"כל הערכה היא הזדמנות לצמיחה"</p>
          <p style="margin-top:20px">צוות Les Mills Israel</p>
        </div>
      </div>
      </body></html>
    `;

    MailApp.sendEmail({
      to: HEAD_TRAINER_EMAIL,
      subject: subject,
      htmlBody: body,
      attachments: [pdfBlob]
    });

    console.log(`✅ PDF summary for ${instructorName} (${isUpdate ? 'update' : 'new'}) sent successfully to ${HEAD_TRAINER_EMAIL}.`);
    trackPerformance('sendPdfSummaryToManager', startTime);
  } catch (error) {
    console.error('Error in sendPdfSummaryToManager:', error.toString());
    trackPerformance('sendPdfSummaryToManager (with error)', startTime);
    throw error;
  }
}

/**
 * Returns encouraging messages based on the assessment outcome
 */
function getEncouragingMessage(outcome) {
  const messages = {
    'Pass': {
      title: 'מעולה! המדריך/ה עבר/ה בהצלחה! 🎉',
      message: 'זו התחלה נהדרת של מסע ההדרכה. כדאי לחגוג את ההישג הזה ולהמשיך לתמוך בהתפתחות.'
    },
    'Pass Pending': {
      title: 'כמעט שם! יש פוטנציאל מצוין 🌱',
      message: 'המדריך/ה מראה יכולות טובות ועם עוד קצת עבודה ותרגול יגיע/תגיע למטרה. הדרך היא חלק מהמסע!'
    },
    'Send New Video': {
      title: 'הזדמנות ללמידה והתפתחות 🎯',
      message: 'לפעמים צריך עוד ניסיון כדי להגיע לרמה הנדרשת. זו הזדמנות מצוינת לזהות נקודות לשיפור ולהתמקד בהן.'
    },
    'default': {
      title: 'תובנות חשובות להמשך המסע 🌟',
      message: 'כל משוב הוא הזדמנות ללמידה. יש כאן תובנות חשובות שיעזרו למדריך/ה להתפתח ולהשתפר.'
    }
  };

  // Handle certification levels
  if (outcome && outcome.includes('Level') && outcome.includes('Certification')) {
    const level = outcome.match(/Level (\d+)/)?.[1];
    if (level) {
      return {
        title: `כל הכבוד! הסמכה ברמה ${level} 🏆`,
        message: `זהו הישג משמעותי! המדריך/ה מדגים/ה יכולות ${level >= 5 ? 'מצוינות' : 'טובות מאוד'} וזה הזמן להמשיך ולשאוף גבוה.`
      };
    }
  }

  return messages[outcome] || messages['default'];
}