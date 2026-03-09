import { useState } from 'react';
import { Plus, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Avatar } from './SocialHub';
import { viewStory } from '../../config/socialApi';

// ── Story Viewer Modal ────────────────────────────────────────────────────────
const StoryViewer = ({ groups, startGroupIdx, onClose }) => {
  const [groupIdx, setGroupIdx] = useState(startGroupIdx);
  const [storyIdx, setStoryIdx] = useState(0);

  const group = groups[groupIdx];
  const story = group?.stories?.[storyIdx];

  if (!story) return null;

  // Auto-mark viewed
  if (story.views?.length === 0) viewStory(story.id).catch(() => {});

  const prev = () => {
    if (storyIdx > 0) setStoryIdx(i => i - 1);
    else if (groupIdx > 0) { setGroupIdx(g => g - 1); setStoryIdx(0); }
    else onClose();
  };

  const next = () => {
    if (storyIdx < group.stories.length - 1) setStoryIdx(i => i + 1);
    else if (groupIdx < groups.length - 1) { setGroupIdx(g => g + 1); setStoryIdx(0); }
    else onClose();
  };

  const progress = ((storyIdx + 1) / group.stories.length) * 100;

  return (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center" onClick={next}>
      <div className="relative w-full max-w-sm h-full max-h-[calc(100dvh)] overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Progress bars */}
        <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 p-3 pt-safe-top">
          {group.stories.map((_, i) => (
            <div key={i} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
              <div className={`h-full bg-white transition-all duration-100 ${i < storyIdx ? 'w-full' : i === storyIdx ? '' : 'w-0'}`}
                style={i === storyIdx ? { width: `${progress}%` } : {}} />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-8 left-0 right-0 z-20 flex items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <Avatar user={group.user} size="sm" ring />
            <div>
              <p className="text-white text-sm font-bold leading-none">{group.user.name}</p>
              <p className="text-white/60 text-xs mt-0.5">
                {new Date(story.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1"><X className="w-6 h-6" /></button>
        </div>

        {/* Story Content */}
        <div className="w-full h-full bg-gray-900">
          {story.type === 'IMAGE' || story.type === 'PHOTO' ? (
            <img src={story.content} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-500 to-rose-600 p-8">
              <p className="text-white text-2xl font-bold text-center leading-relaxed">{story.content}</p>
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/30 pointer-events-none" />
        </div>

        {/* Caption */}
        {story.caption && (
          <div className="absolute bottom-0 left-0 right-0 z-20 px-5 pb-8 bg-gradient-to-t from-black/60">
            <p className="text-white text-sm font-medium">{story.caption}</p>
            {story.location && <p className="text-white/60 text-xs mt-1">📍 {story.location}</p>}
          </div>
        )}

        {/* Tap zones */}
        <button className="absolute left-0 top-0 bottom-0 w-1/3 z-10 cursor-pointer" onClick={prev} />
        <button className="absolute right-0 top-0 bottom-0 w-1/3 z-10 cursor-pointer" onClick={next} />
      </div>
    </div>
  );
};

// ── Story Ring ────────────────────────────────────────────────────────────────
const StoryRing = ({ group, onClick }) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1.5 flex-shrink-0 group">
    <div className={`p-0.5 rounded-full ${group.hasViewed ? 'bg-gray-200' : 'bg-gradient-to-tr from-orange-400 via-rose-500 to-purple-500'}`}>
      <div className="p-0.5 bg-white rounded-full">
        <Avatar user={group.user} size="lg" />
      </div>
    </div>
    <span className="text-xs text-gray-600 font-medium truncate w-16 text-center leading-tight">
      {group.isOwn ? 'Your story' : group.user.name.split(' ')[0]}
    </span>
  </button>
);

// ── StoryBar ──────────────────────────────────────────────────────────────────
const StoryBar = ({ stories, currentUser, onAddStory }) => {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [startIdx, setStartIdx] = useState(0);

  const openStory = (idx) => { setStartIdx(idx); setViewerOpen(true); };

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3.5 overflow-x-auto scrollbar-hide">
        <div className="flex gap-4 items-start w-max">
          {/* Add Story Button */}
          <button onClick={onAddStory} className="flex flex-col items-center gap-1.5 flex-shrink-0 group">
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-orange-300 flex items-center justify-center bg-orange-50 group-hover:bg-orange-100 transition-colors">
              <Plus className="w-6 h-6 text-orange-400" />
            </div>
            <span className="text-xs text-gray-500 font-medium">Add Story</span>
          </button>

          {/* Story Groups */}
          {stories.map((group, i) => (
            <StoryRing key={group.user.id} group={group} onClick={() => openStory(i)} />
          ))}

          {stories.length === 0 && (
            <div className="flex items-center justify-center h-16 px-4">
              <p className="text-xs text-gray-400">Follow travelers to see their stories</p>
            </div>
          )}
        </div>
      </div>

      {viewerOpen && (
        <StoryViewer groups={stories} startGroupIdx={startIdx} onClose={() => setViewerOpen(false)} />
      )}
    </>
  );
};

export default StoryBar;