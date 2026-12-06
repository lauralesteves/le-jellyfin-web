import { LibraryTab } from 'types/libraryTab';
import type { LibraryTabContent } from 'types/libraryTabContent';
import { SectionType } from 'types/sections';

// LE Jellyfin: tab hidden, kept (exported) so upstream merges stay small.
export const seriestimersTabContent: LibraryTabContent = {
    viewType: LibraryTab.SeriesTimers,
    isPaginationEnabled: false,
    isBtnFilterEnabled: false,
    isBtnGridListEnabled: false,
    isBtnSortEnabled: false,
    isAlphabetPickerEnabled: false
};

// LE Jellyfin: tab hidden, kept (exported) so upstream merges stay small.
export const scheduleTabContent: LibraryTabContent = {
    viewType: LibraryTab.Schedule,
    sectionsView: {
        programSections: [SectionType.ActiveRecordings],
        isLiveTvUpcomingRecordings: true
    }
};

// LE Jellyfin: tab hidden, kept (exported) so upstream merges stay small.
export const recordingsTabContent: LibraryTabContent = {
    viewType: LibraryTab.Recordings,
    sectionsView: {
        programSections: [
            SectionType.LatestRecordings,
            SectionType.RecordingFolders
        ]
    }
};

const channelsTabContent: LibraryTabContent = {
    viewType: LibraryTab.Channels,
    // LE Jellyfin: the tab shows the IPTV folders (LeFoldersView); paging and filters belong to the
    // flat list and would only confuse there.
    isPaginationEnabled: false,
    isBtnFilterEnabled: false,
    isBtnGridListEnabled: false,
    isBtnSortEnabled: false,
    isAlphabetPickerEnabled: false
};

// LE Jellyfin: tab hidden, kept (exported) so upstream merges stay small.
export const programsTabContent: LibraryTabContent = {
    viewType: LibraryTab.Programs,
    sectionsView: {
        programSections: [
            SectionType.ActivePrograms,
            SectionType.UpcomingEpisodes,
            SectionType.UpcomingMovies,
            SectionType.UpcomingSports,
            SectionType.UpcomingKids,
            SectionType.UpcomingNews
        ]
    }
};

// LE Jellyfin: tab hidden, kept (exported) so upstream merges stay small.
export const guideTabContent: LibraryTabContent = {
    viewType: LibraryTab.Guide
};

const leCatalogTabContent: LibraryTabContent = {
    viewType: LibraryTab.LeCatalog,
    isPaginationEnabled: false,
    isBtnFilterEnabled: false,
    isBtnGridListEnabled: false,
    isBtnSortEnabled: false,
    isAlphabetPickerEnabled: false
};

// LE Jellyfin: Canais and Catálogo only (see libraryRoutes).
const liveTvViews: Record<number, LibraryTabContent> = {
    0: channelsTabContent,
    1: leCatalogTabContent
};

export default liveTvViews;
