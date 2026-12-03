export const loadGooglePicker = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('Window not found'));
    if (window.google?.picker) return resolve();

    const checkGapi = () => {
      if (window.gapi) {
        window.gapi.load('picker', () => {
          resolve();
        });
        return true;
      }
      return false;
    };

    if (checkGapi()) return;

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (checkGapi()) {
        clearInterval(interval);
      } else if (attempts > 30) {
        clearInterval(interval);
        reject(new Error('Google Picker API script timed out. Please check your network connection.'));
      }
    }, 100);
  });
};

export const openGooglePicker = async ({
  accessToken,
  viewType = 'all',
  onPicked,
  onCancel,
  title = 'Select Medical Records from Google Drive'
}: {
  accessToken: string;
  viewType?: 'all' | 'images' | 'pdf';
  onPicked: (docs: google.picker.PickerDoc[]) => void;
  onCancel?: () => void;
  title?: string;
}): Promise<void> => {
  await loadGooglePicker();

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  let view: any = google.picker.ViewId.DOCS;
  if (viewType === 'images') {
    view = new google.picker.DocsView(google.picker.ViewId.DOCS_IMAGES);
  } else if (viewType === 'pdf') {
    view = new google.picker.DocsView(google.picker.ViewId.PDFS);
  }

  const builder = new google.picker.PickerBuilder()
    .addView(view)
    .setOAuthToken(accessToken)
    .setTitle(title)
    .setOrigin(pickerOrigin)
    .setCallback((data: google.picker.PickerResponse) => {
      if (data.action === google.picker.Action.PICKED) {
        if (data.docs && data.docs.length > 0) {
          onPicked(data.docs);
        }
      } else if (data.action === google.picker.Action.CANCEL) {
        if (onCancel) onCancel();
      }
    });

  const picker = builder.build();
  picker.setVisible(true);
};
