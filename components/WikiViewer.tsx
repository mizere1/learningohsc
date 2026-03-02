import React, { useState, useEffect } from 'react';
import { X, Globe } from 'lucide-react';
import Spinner from './Spinner';

interface WikiViewerProps {
    topic: string;
    onClose: () => void;
}

const WikiViewer: React.FC<WikiViewerProps> = ({ topic, onClose }) => {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!topic) return;

        const controller = new AbortController();
        const signal = controller.signal;

        const fetchWikiContent = async () => {
            setLoading(true);
            setError(null);
            setContent('');
            const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(topic)}&prop=text&formatversion=2&format=json&origin=*`;

            try {
                const response = await fetch(url, { signal });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();

                if (data.error) {
                    if (data.error.code === 'missingtitle') {
                        setError(`We couldn't find a Wikipedia page for "${topic}". Please check the spelling or try a different topic.`);
                    } else {
                        setError(`An error occurred while fetching from Wikipedia: ${data.error.info}`);
                    }
                } else if (!data.parse?.text) {
                     setError(`The Wikipedia page for "${topic}" exists, but it appears to be empty or is a redirect. Please try another topic.`);
                } else {
                    let htmlContent = data.parse.text;
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(htmlContent, 'text/html');

                    // Remove unwanted elements for a cleaner view
                    doc.querySelectorAll('.mw-editsection, .infobox, .sidebar, .sistersitebox, .toc, .thumb, .gallery').forEach(el => el.remove());

                    // Rewrite links to open in a new tab and be absolute
                    doc.querySelectorAll('a').forEach(a => {
                        const href = a.getAttribute('href');
                        if (href && href.startsWith('/wiki/')) {
                            a.href = `https://en.wikipedia.org${href}`;
                            a.target = '_blank';
                            a.rel = 'noopener noreferrer';
                        }
                    });

                    setContent(doc.body.innerHTML);
                }
            } catch (err: any) {
                if (err.name !== 'AbortError') {
                    console.error("Failed to fetch Wikipedia content:", err);
                    setError('Could not connect to Wikipedia. Please check your network connection.');
                }
            } finally {
                if (!signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchWikiContent();

        return () => {
            controller.abort();
        };
    }, [topic]);

    const title = topic.replace(/_/g, ' ');

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <style>
                {`
                .wiki-content-view {
                    line-height: 1.6;
                }
                .wiki-content-view h1, .wiki-content-view h2, .wiki-content-view h3, .wiki-content-view h4 {
                    font-weight: 600;
                    margin-top: 1.5em;
                    margin-bottom: 0.5em;
                }
                .wiki-content-view h1 { font-size: 1.75em; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3em; }
                .wiki-content-view h2 { font-size: 1.5em; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3em; }
                .wiki-content-view h3 { font-size: 1.25em; }
                .wiki-content-view p { margin-bottom: 1em; }
                .wiki-content-view a { color: #002147; text-decoration: underline; }
                .wiki-content-view a:hover { color: #C5B358; }
                .wiki-content-view ul, .wiki-content-view ol { margin-left: 1.5em; margin-bottom: 1em; }
                .wiki-content-view ul { list-style-type: disc; }
                .wiki-content-view ol { list-style-type: decimal; }
                .wiki-content-view blockquote { border-left: 4px solid #e2e8f0; padding-left: 1em; margin-left: 0; font-style: italic; }
                .wiki-content-view code { background-color: #f1f5f9; padding: 0.2em 0.4em; border-radius: 3px; }
                `}
            </style>
            <div
                className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="wiki-viewer-title"
            >
                <header className="flex items-center justify-between p-3 border-b bg-gray-50 rounded-t-lg">
                    <div className="flex items-center min-w-0">
                        <Globe className="h-5 w-5 mr-3 text-oxford-blue flex-shrink-0"/>
                        <h2 id="wiki-viewer-title" className="font-bold text-gray-800 truncate" title={title}>{title}</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="bg-gray-200 text-gray-700 rounded-full p-1.5 hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-oxford-blue"
                        aria-label="Close Class Notes"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </header>
                <div className="p-4 sm:p-6 overflow-y-auto flex-grow wiki-content-view">
                    {loading && (
                        <div className="flex flex-col items-center justify-center h-full">
                            <Spinner />
                            <p className="mt-4 text-gray-600">Loading class notes...</p>
                        </div>
                    )}
                    {error && (
                        <div className="text-center text-red-600 p-8">
                            <h3 className="font-bold">Error</h3>
                            <p>{error}</p>
                        </div>
                    )}
                    {content && !loading && !error && (
                         <div dangerouslySetInnerHTML={{ __html: content }} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default WikiViewer;