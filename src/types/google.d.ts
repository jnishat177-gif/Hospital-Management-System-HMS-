// TypeScript declarations for Google API (gapi) and Google Picker
declare namespace google {
  namespace picker {
    enum Action {
      CANCEL = 'cancel',
      PICKED = 'picked'
    }

    enum ViewId {
      DOCS = 'all',
      DOCS_IMAGES = 'images',
      DOCS_IMAGES_AND_VIDEOS = 'images-and-videos',
      DOCUMENTS = 'documents',
      FOLDERS = 'folders',
      PDFS = 'pdf',
      PRESENTATIONS = 'presentations',
      SPREADSHEETS = 'spreadsheets'
    }

    class DocsView {
      constructor(viewId?: ViewId);
      setIncludeFolders(include: boolean): DocsView;
      setMimeTypes(mimeTypes: string): DocsView;
      setMode(mode: any): DocsView;
      setParent(folderId: string): DocsView;
    }

    class Picker {
      setVisible(visible: boolean): void;
    }

    class PickerBuilder {
      constructor();
      addView(view: ViewId | DocsView): PickerBuilder;
      addViewGroup(viewGroup: any): PickerBuilder;
      setOAuthToken(token: string): PickerBuilder;
      setDeveloperKey(key: string): PickerBuilder;
      setCallback(callback: (data: PickerResponse) => void): PickerBuilder;
      setOrigin(origin: string): PickerBuilder;
      setTitle(title: string): PickerBuilder;
      setSize(width: number, height: number): PickerBuilder;
      enableFeature(feature: any): PickerBuilder;
      build(): Picker;
    }

    interface PickerDoc {
      id: string;
      name: string;
      mimeType: string;
      url: string;
      iconUrl?: string;
      description?: string;
      sizeBytes?: number;
      lastEditedUtc?: number;
    }

    interface PickerResponse {
      action: Action;
      docs?: PickerDoc[];
    }
  }
}

declare namespace gapi {
  function load(apiName: string, callback: () => void): void;
}

interface Window {
  gapi: typeof gapi;
  google: typeof google;
}
