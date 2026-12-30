// Standalone Apps Script, advanced Gmail service v1. No message bodies or logs.
function previewIntake() { return intake_(false); }
function collectIntake() { return intake_(true); }

function intake_(write) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw Error('Another intake is running');
  try {
    const users = Gmail.Users;
    if (users.getProfile('me').emailAddress !== 'platinumarcade1981@gmail.com') {
      throw Error('Wrong mailbox');
    }
    const pending = 'Aurora/Pending', reviewed = 'Aurora/Reviewed';
    const labels = users.Labels.list('me').labels || [];
    const lookup = name => labels.find(label => label.name === name);
    const query = 'to:platinumarcade1981@gmail.com -in:sent -in:drafts {subject:"Bug Report" subject:"Feature Request"}';
    const exclusions = [pending,reviewed].filter(lookup).map(name => '-label:'+name);
    // Always restart at the first unmatched page: changing labels shifts page tokens.
    const page = users.Messages.list('me', {
      q:[query,...exclusions].join(' '),maxResults:50,includeSpamTrash:false
    });
    const messages = page.messages || [];
    let queued = 0;
    if (write && messages.length) {
      const target = lookup(pending) || users.Labels.create({name:pending},'me');
      for (const message of messages) {
        const current = users.Messages.get('me',message.id,{format:'minimal'});
        const ids = current.labelIds || [];
        if ([target.id,lookup(reviewed)?.id,'TRASH','SPAM','SENT','DRAFT'].some(id => ids.includes(id))) continue;
        users.Messages.modify({addLabelIds:[target.id]},'me',message.id);
        queued++;
      }
    }
    const spam = users.Messages.list('me',{
      q:query+' in:spam -in:trash',includeSpamTrash:true,maxResults:1
    });
    const result = {candidates:messages.length,queued,more:!!page.nextPageToken,
      reviewSpam:!!spam.messages?.length};
    console.log(JSON.stringify(result));
    return result;
  } finally { lock.releaseLock(); }
}
