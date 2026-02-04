import * as Constants from 'config/constants';
import { Innertube } from 'youtubei.js';

import type { YTNodes } from 'youtubei.js';
import type { VideoId } from "common/params";
import { VideoInfo } from 'youtubei.js/dist/src/parser/youtube';

let global_youtube: Innertube | null;

type Video = YTNodes.CompactVideo | YTNodes.GridVideo | YTNodes.PlaylistPanelVideo | YTNodes.PlaylistVideo | YTNodes.ReelItem | YTNodes.Video | YTNodes.WatchCardCompactVideo | YTNodes.ShortsLockupView;

async function getYoutube(): Promise<Innertube> {
  if (!global_youtube) {
    console.log("Creating new youtube client");
    global_youtube = await Innertube.create({ generate_session_locally: true });
  }
  console.log("Using extant youtube client");
  return global_youtube;
}

export async function getVideoNewClient(videoId: VideoId): Promise<VideoInfo> {
  return await Innertube.create({ generate_session_locally: true })
    .then(client => client.getInfo(videoId));
}

export async function getVideo(videoId: VideoId): Promise<VideoInfo> {
  const youtube = await getYoutube();
  return await youtube.getInfo(videoId);
}

export async function getVideosForCategory(category: string): Promise<Video[]> {
  const youtube = await getYoutube();

  const results = new Array<Video>;
  let feed;

  const info = Constants.CATEGORY_CHANNEL_MAP[category];
  if (info) {
    if (info.type === 'channel') {
      const channel = await youtube.getChannel(info.id);
      const videos = await channel.getVideos();
      results.push(...videos.videos);

      if (videos.has_continuation) {
        feed = await videos.getContinuation();
      }
    } else if (info.type === 'playlist') {
      feed = await youtube.getPlaylist(info.id);
      results.push(...feed.videos);
    }
  }

  while (feed?.has_continuation) {
    feed = await feed.getContinuation();
    results.push(...feed.videos);
  }

  return results;
}
