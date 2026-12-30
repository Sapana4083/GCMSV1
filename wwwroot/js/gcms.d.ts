interface Window {
    GCMS: {
        alert(message: string, type?: string, callback?: () => void): void;
        confirm(message: string, onYes: () => void): void;
    };
}

declare const GCMS: Window["GCMS"];

interface JQuery<TElement = HTMLElement> {
    select2(options?: { width?: string; placeholder?: string }): this;
    DataTable(options?: {
        responsive?: boolean;
        autoWidth?: boolean;
        order?: Array<[number, "asc" | "desc"]>;
    }): {
        clear(): { destroy(): void };
        destroy(): void;
    };
}