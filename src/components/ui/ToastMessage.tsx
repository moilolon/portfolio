interface ToastMessageProps {
  message: string;
  type: 'success' | 'error';
  isVisible: boolean;
}

// What a notice looks like. An error is neither shown nor read aloud on small screens: it would
// cover the window it is about, which has to say it by itself. It is hidden with CSS, so that it
// never flashes while the width of the page is found out.
export default function ToastMessage({ message, type, isVisible }: ToastMessageProps) {
  return (
    // An error interrupts the screen reader, a confirmation waits its turn
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`fixed bottom-4 right-4 z-50 p-4 rounded-lg shadow-lg transform transition-all duration-300 ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      } ${type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white max-sm:hidden'}`}
    >
      {message}
    </div>
  );
}
