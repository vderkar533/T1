import Swal from 'sweetalert2';

export async function confirmDialog({ title = 'Are you sure?', text = 'This action will be applied.', confirmButtonText = 'Confirm' }) {
  const result = await Swal.fire({
    title,
    text,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText,
    confirmButtonColor: '#c21a22',
    customClass: {
      container: 'app-confirm-dialog-container'
    }
  });
  return result.isConfirmed;
}
