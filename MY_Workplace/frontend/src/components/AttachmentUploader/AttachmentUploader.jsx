import { Button, Stack, Typography, IconButton } from '@mui/material';
import { FiUploadCloud, FiTrash2 } from 'react-icons/fi';
import { useRef, useState } from 'react';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function AttachmentUploader({ files = [], onChange }) {
  const [sizeError, setSizeError] = useState(false);
  const inputRef = useRef(null);
  const handleFileChange = (event) => {
    const newFiles = Array.from(event.target.files || []);
    const accepted = newFiles.filter((file) => file.size <= MAX_FILE_SIZE);
    setSizeError(accepted.length !== newFiles.length);
    onChange([...files, ...accepted]);
    event.target.value = '';
  };

  const handleRemoveFile = (indexToRemove) => {
    onChange(files.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <Stack spacing={1.5}>
      <Button
        type="button"
        variant="outlined"
        startIcon={<FiUploadCloud />}
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => inputRef.current?.click()}
      >
        Upload Attachments
      </Button>
      <input ref={inputRef} hidden type="file" multiple onChange={handleFileChange} />
      <Typography variant="caption" color="text.secondary">Maximum file size: 5 MB per attachment.</Typography>
      {sizeError && (
        <Typography variant="caption" color="error">Files larger than 5 MB are not allowed.</Typography>
      )}
      
      {files.map((file, idx) => (
        <Stack key={idx} direction="row" alignItems="center" spacing={1} sx={{ maxWidth: '100%' }}>
          <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file.name}
          </Typography>
          <IconButton size="small" onClick={() => handleRemoveFile(idx)} color="error">
            <FiTrash2 />
          </IconButton>
        </Stack>
      ))}
    </Stack>
  );
}

export default AttachmentUploader;
