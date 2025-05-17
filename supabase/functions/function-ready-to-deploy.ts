function addUIInstructions(systemMessage) {
  systemMessage += "\n\nIf relevant, you'll end your answer by suggesting a few quick follow up inputs to the user and format it with <f> tags. For example if asking a question like \"Do you live in NYC\" you can suggest <f>Yes</f> <f>No</f>. Keep in mind that the suggest answers or follow up should be kept short and look like it's a message written by the user not you as an answer or follow up. And only use if it makes sense";
  
  systemMessage += "\n\nWhen you are ready to close the conversation in the next interaction or believe the conversation is nearing its conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation.";
  
  return systemMessage;
} 