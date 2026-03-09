import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MessageCircle, UserPlus, UserCheck, MoreHorizontal, Grid, Heart, MapPin, Flag, Ban, Loader } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getPublicProfile, getUserPosts, followUser, unfollowUser, blockUser, reportUser } from '../../config/socialApi';
import { Avatar } from './SocialHub';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const SocialProfile = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [stats, setStats] = useState({ postCount: 0, followerCount: 0, followingCount: 0 });
  const [showMenu, setShowMenu] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);

  const isOwnProfile = userId === me?.id;

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [profRes, postsRes] = await Promise.all([
          getPublicProfile(userId),
          getUserPosts(userId, { limit: 18, skip: 0 })
        ]);
        setProfile(profRes.data.data.user);
        setStats(profRes.data.data.stats);
        setIsFollowing(profRes.data.data.isFollowing);
        setPosts(postsRes.data.data.posts);
      } catch { toast.error('Profile not found'); navigate('/social'); }
      finally { setLoading(false); }
    };
    load();
  }, [userId]);

  const handleFollow = async () => {
    const was = isFollowing;
    setIsFollowing(!was);
    setStats(s => ({ ...s, followerCount: was ? s.followerCount - 1 : s.followerCount + 1 }));
    try {
      if (was) await unfollowUser(userId);
      else { await followUser(userId); toast.success(`Following ${profile?.name}`); }
    } catch { setIsFollowing(was); setStats(s => ({ ...s, followerCount: was ? s.followerCount + 1 : s.followerCount - 1 })); }
  };

  const handleBlock = async () => {
    setShowMenu(false);
    if (!confirm(`Block ${profile?.name}?`)) return;
    try { await blockUser(userId); toast.success('User blocked'); navigate('/social'); }
    catch { toast.error('Failed'); }
  };

  const handleReport = async () => {
    setShowMenu(false);
    try { await reportUser(userId, 'SPAM', 'Reported from profile'); toast.success('Reported'); }
    catch { toast.error('Failed'); }
  };

  if (loading) return (
    <Layout>
      <div className="min-h-screen bg-[#f8f7f5] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-[3px] border-orange-400 border-t-transparent animate-spin" />
      </div>
    </Layout>
  );

  if (!profile) return null;

  return (
    <Layout>
      <div className="min-h-screen bg-[#f8f7f5]">
        {/* Profile Header */}
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="flex items-start gap-6 mb-6">
              <Avatar user={profile} size="2xl" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <h1 className="text-xl font-black text-gray-900">{profile.name}</h1>
                    {(profile.city || profile.country) && (
                      <p className="text-sm text-gray-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5" />{[profile.city, profile.country].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                  {!isOwnProfile && (
                    <div className="relative">
                      <button onClick={() => setShowMenu(m => !m)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <MoreHorizontal className="w-5 h-5 text-gray-400" />
                      </button>
                      {showMenu && (
                        <div className="absolute right-0 top-10 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 w-40 z-20">
                          <button onClick={handleReport} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-gray-700 hover:bg-gray-50 text-sm"><Flag className="w-4 h-4" />Report</button>
                          <button onClick={handleBlock} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-red-500 hover:bg-red-50 text-sm"><Ban className="w-4 h-4" />Block</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="flex gap-6 mt-4 mb-4">
                  {[
                    { label: 'Posts', value: stats.postCount },
                    { label: 'Followers', value: stats.followerCount },
                    { label: 'Following', value: stats.followingCount },
                  ].map(({ label, value }) => (
                    <div key={label} className="text-center">
                      <p className="text-lg font-black text-gray-900">{value}</p>
                      <p className="text-xs text-gray-400 font-medium">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                {!isOwnProfile ? (
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={handleFollow}
                      className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-bold transition-all ${
                        isFollowing ? 'bg-gray-100 text-gray-700 hover:bg-red-50 hover:text-red-500' : 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm'
                      }`}>
                      {isFollowing ? <><UserCheck className="w-4 h-4" />Following</> : <><UserPlus className="w-4 h-4" />Follow</>}
                    </button>
                    <button onClick={() => navigate(`/social/messages/${userId}`)}
                      className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                      <MessageCircle className="w-4 h-4" />Message
                    </button>
                  </div>
                ) : (
                  <button onClick={() => navigate('/profile/edit')}
                    className="px-5 py-2 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                    Edit Profile
                  </button>
                )}
              </div>
            </div>

            {/* Bio + Tags */}
            {profile.bio && <p className="text-sm text-gray-700 mb-3 leading-relaxed">{profile.bio}</p>}
            {profile.interests?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {profile.interests.map((t, i) => (
                  <span key={i} className="bg-orange-50 text-orange-600 text-xs font-semibold px-2.5 py-1 rounded-full">{t}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Posts Grid */}
        <div className="max-w-2xl mx-auto px-4 py-5">
          <div className="flex items-center gap-2 mb-4">
            <Grid className="w-4 h-4 text-gray-500" />
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Posts</h2>
          </div>
          {posts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-14 text-center shadow-sm">
              <p className="text-gray-400 text-sm">No posts yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1 rounded-2xl overflow-hidden">
              {posts.map(post => (
                <button key={post.id} onClick={() => setSelectedPost(post)}
                  className="aspect-square overflow-hidden relative bg-gray-100 hover:opacity-90 transition-opacity group">
                  {post.images?.[0] ? (
                    <img src={post.images[0]} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-orange-100 to-rose-100 flex items-center justify-center p-3">
                      <p className="text-xs text-gray-500 text-center line-clamp-3">{post.caption}</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-3 text-white text-sm font-bold">
                      <span className="flex items-center gap-1"><Heart className="w-4 h-4 fill-white" />{post._count?.reactions || 0}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Post Lightbox */}
        {selectedPost && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedPost(null)}>
            <div className="bg-white rounded-2xl overflow-hidden max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
              {selectedPost.images?.[0] && (
                <img src={selectedPost.images[0]} alt="" className="w-full aspect-square object-cover" />
              )}
              <div className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar user={profile} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-gray-900">{profile.name}</p>
                    {selectedPost.location && <p className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{selectedPost.location}</p>}
                  </div>
                </div>
                {selectedPost.caption && <p className="text-sm text-gray-800">{selectedPost.caption}</p>}
                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-50">
                  <span className="flex items-center gap-1.5 text-gray-500 text-sm"><Heart className="w-4 h-4" />{selectedPost._count?.reactions || 0}</span>
                  <span className="flex items-center gap-1.5 text-gray-500 text-sm"><MessageCircle className="w-4 h-4" />{selectedPost._count?.comments || 0}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default SocialProfile;