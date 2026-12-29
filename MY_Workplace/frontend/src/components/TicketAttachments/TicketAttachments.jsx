import { Stack, Typography } from '@mui/material';
import { toast } from 'react-toastify';
import { ticketApi } from '../../api/services';

const isEmployeeAttachment = (attachment) =>
  String(attachment.UploadedByRole || '').toLowerCase() === 'employee';

function AttachmentGroup({ title, attachments, onOpen }) {
  if (!attachments.length) return null;

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
        {title} ({attachments.length})
      </Typography>
      {attachments.map((attachment) => (
        <Stack key={attachment.AttachmentID} direction="row" alignItems="center" spacing={1}>
          <Typography
            component="button"
            type="button"
            onClick={() => onOpen(attachment)}
            sx={{
              background: 'none', border: 0, cursor: 'pointer', padding: 0, textAlign: 'left',
              fontSize: '0.85rem', color: 'primary.main', fontWeight: 500,
              '&:hover': { textDecoration: 'underline' }
            }}
          >
            {attachment.OriginalName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            ({Math.round(attachment.FileSize / 1024)} KB)
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

function TicketAttachments({ ticketId, attachments = [] }) {
  if (!attachments.length) return null;

  const userAttachments = attachments.filter(isEmployeeAttachment);
  const hrAttachments = attachments.filter((attachment) => !isEmployeeAttachment(attachment));

  const openAttachment = async (attachment) => {
    const isPdf = attachment.MimeType === 'application/pdf' || /\.pdf$/i.test(attachment.OriginalName || '');
    const preview = isPdf ? window.open('', '_blank') : null;
    if (preview) {
      preview.opener = null;
      preview.document.title = `Opening ${attachment.OriginalName || 'PDF'}...`;
    }

    try {
      const response = await ticketApi.downloadAttachment(ticketId, attachment.AttachmentID);
      const payload = response?.data instanceof Blob ? response.data : response;
      if (!(payload instanceof Blob)) throw new Error('The attachment response is not a valid file.');

      const blob = payload.type
        ? payload
        : new Blob([payload], { type: attachment.MimeType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      if (isPdf) {
        if (!preview) throw new Error('Please allow pop-ups to open this PDF.');
        preview.location.replace(url);
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = attachment.OriginalName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      if (preview && !preview.closed) preview.close();
      toast.error(error.message || 'Unable to open attachment');
    }
  };

  return (
    <Stack spacing={2} sx={{ mt: 3, pt: 2.5, borderTop: '1px solid #e2e8f0' }}>
      <AttachmentGroup title="User Attachments" attachments={userAttachments} onOpen={openAttachment} />
      <AttachmentGroup title="HR Team Attachments" attachments={hrAttachments} onOpen={openAttachment} />
    </Stack>
  );
}

export default TicketAttachments;
