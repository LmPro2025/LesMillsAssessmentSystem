/**
 * Les Mills Form Response ID Handler
 * This script should be installed in EACH of the Google Forms.
 * Its only purpose is to capture the unique response ID and add it to the spreadsheet.
 */

/**
 * Main function that runs when a form is submitted.
 * It gets the response ID and writes it to a new "Response_ID" column in the linked sheet.
 */
function onFormSubmit(e) {
  onFormSubmit_addResponseId(e);
}

function onFormSubmit_addResponseId(e) {
  try {
    // Get the response object from the event
    const formResponse = e.response;
    if (!formResponse) {
      console.error('No form response object found in the event.');
      return;
    }

    // Get the unique ID of this specific submission
    const responseId = formResponse.getId();
    if (!responseId) {
      console.error('Could not get response ID.');
      return;
    }

    // Get the spreadsheet linked to this form
    const form = FormApp.getActiveForm();
    const spreadsheetId = form.getDestinationId();
    if (!spreadsheetId) {
      console.error(`This form (${form.getTitle()}) does not have a linked response sheet.`);
      return;
    }

    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    // Assumes the responses are in the first sheet of the spreadsheet
    const sheet = spreadsheet.getSheets()[0]; 

    const lastRow = sheet.getLastRow();
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    
    // Find the 'Response_ID' column or create it if it doesn't exist
    let responseIdColumnIndex = headers.indexOf("Response_ID");
    let responseIdColumn;

    if (responseIdColumnIndex !== -1) {
      // If the column already exists
      responseIdColumn = responseIdColumnIndex + 1;
    } else {
      // If the column doesn't exist, create it
      responseIdColumn = headers.length + 1;
      sheet.getRange(1, responseIdColumn).setValue("Response_ID");
    }

    // Write the response ID to the correct cell in the last row
    sheet.getRange(lastRow, responseIdColumn).setValue(responseId);
    
    console.log(`✅ Added Response ID ${responseId} to row ${lastRow} in sheet "${sheet.getName()}".`);
  
  } catch (error) {
    // Log any errors to the execution log for debugging
    console.error(`Error in onFormSubmit_addResponseId: ${error.toString()}`);
  }
}

/**
 * Sets up the trigger for the onFormSubmit function.
 * You only need to run this function ONCE from the script editor for each form.
 */
function setupFormTrigger() {
  const form = FormApp.getActiveForm();
  
  // Delete any existing triggers to prevent duplicates
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (trigger.getHandlerFunction() === 'onFormSubmit' || trigger.getHandlerFunction() === 'onFormSubmit_addResponseId') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // Create a new trigger using the standard function name
  ScriptApp.newTrigger('onFormSubmit')
    .forForm(form)
    .onFormSubmit()
    .create();
  
  console.log('✅ Form submit trigger for adding Response ID created successfully.');
}
