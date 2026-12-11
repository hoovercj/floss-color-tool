import { BrowserRouter, Route, Routes } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer, Header } from './components/Layout';
import { CatalogProvider } from './data/catalog-context';
import { AboutPage } from './pages/AboutPage';
import { BrowseRoute } from './pages/BrowsePage';
import { ComparePage } from './pages/ComparePage';
import { ImagePage } from './pages/ImagePage';
import { PalettePage } from './pages/PalettePage';
import { StashPage } from './pages/StashPage';
import './styles/global.css';

const App = () => (
    <BrowserRouter basename="/floss-color-tool">
        <Header />
        <main>
            <ErrorBoundary>
                <CatalogProvider fallback={<p className="page-message">Loading colors…</p>}>
                    <Routes>
                        <Route path="/" element={<BrowseRoute />} />
                        <Route path="/palette" element={<PalettePage />} />
                        <Route path="/stash" element={<StashPage />} />
                        <Route path="/compare" element={<ComparePage />} />
                        <Route path="/image" element={<ImagePage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/:brandId" element={<BrowseRoute />} />
                    </Routes>
                </CatalogProvider>
            </ErrorBoundary>
        </main>
        <Footer />
    </BrowserRouter>
);

export default App;
