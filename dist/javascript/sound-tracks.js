function enhanceSoundTracks(section, Widget) {
  let iframe = section.querySelector('.sound-player');
  const library = section.querySelector('.sound-library');
  const list = section.querySelector('.sound-tracks');
  const playlistUrl = iframe.src;
  const playlistHeight = iframe.height;
  let player = Widget(iframe);
  const events = Widget.Events;
  let activeButton;
  let playing = false;
  let loadTimer;

  function updateControl() {
    if (!activeButton) return;
    const title = activeButton.querySelector('.sound-track-title').textContent;
    activeButton.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${title}`);
    activeButton.querySelector('.sound-track-control').className =
      `sound-track-control ${playing ? 'ri-pause-fill' : 'ri-play-fill'}`;
  }

  function restorePlaylist() {
    window.clearTimeout(loadTimer);
    const restoreFocus = library.contains(document.activeElement);
    library.hidden = true;
    iframe.height = playlistHeight;
    iframe.src = playlistUrl;
    if (restoreFocus) iframe.focus();
  }

  function loadTrack(track, button, autoplay) {
    activeButton?.removeAttribute('aria-current');
    playing = false;
    updateControl();
    activeButton = button;
    button.setAttribute('aria-current', 'true');
    updateControl();
    window.clearTimeout(loadTimer);
    const url = new URL(playlistUrl);
    url.searchParams.set('url', track.permalink_url);
    url.searchParams.set('auto_play', String(autoplay));
    const trackFrame = iframe.cloneNode(false);
    trackFrame.src = url.href;
    trackFrame.height = '166';
    [events.PLAY, events.PAUSE, events.FINISH, events.ERROR, events.READY].forEach(event => player.unbind(event));
    iframe.replaceWith(trackFrame);
    iframe = trackFrame;
    player = Widget(iframe);
    bindPlayback();
    loadTimer = window.setTimeout(restorePlaylist, 10000);
    player.bind(events.READY, () => window.clearTimeout(loadTimer));
  }

  function addTrack(track) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const art = document.createElement('span');
    const title = document.createElement('span');
    const duration = document.createElement('span');
    const control = document.createElement('i');

    button.type = 'button';
    button.className = 'sound-track';
    button.setAttribute('aria-label', `Play ${track.title}`);
    art.className = 'sound-track-art ri-music-2-line';
    art.setAttribute('aria-hidden', 'true');
    const artwork = track.artwork_url || track.user?.avatar_url;
    if (artwork) {
      const image = document.createElement('img');
      image.src = artwork;
      image.alt = '';
      image.loading = 'lazy';
      art.classList.remove('ri-music-2-line');
      image.addEventListener('error', () => {
        image.remove();
        art.classList.add('ri-music-2-line');
      });
      art.append(image);
    }

    title.className = 'sound-track-title';
    title.textContent = track.title;
    duration.className = 'sound-track-duration';
    if (track.duration > 0) {
      const seconds = Math.floor(track.duration / 1000);
      duration.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }
    control.className = 'sound-track-control ri-play-fill';
    control.setAttribute('aria-hidden', 'true');

    button.append(art, title, duration, control);
    item.append(button);
    list.append(item);
    button.addEventListener('click', () => {
      if (button === activeButton) player.toggle();
      else loadTrack(track, button, true);
    });
    return button;
  }

  section.addEventListener('toggle', () => {
    if (!section.open) player.pause();
  });

  function bindPlayback() {
    player.bind(events.PLAY, () => {
      if (!section.open) {
        player.pause();
        return;
      }
      playing = true;
      updateControl();
    });

    function markPaused() {
      playing = false;
      updateControl();
    }

    player.bind(events.PAUSE, markPaused);
    player.bind(events.FINISH, markPaused);
    player.bind(events.ERROR, () => {
      if (!library.hidden) restorePlaylist();
    });
  }

  bindPlayback();
  player.bind(events.READY, () => {
    player.unbind(events.READY);
    player.getSounds(sounds => {
      const tracks = sounds?.filter(track => track.permalink_url && track.title);
      if (!tracks?.length) return;
      player.isPaused(paused => {
        if (!paused || playing || document.activeElement === iframe) return;
        const buttons = tracks.map(addTrack);
        library.hidden = false;
        loadTrack(tracks[0], buttons[0], false);
      });
    });
  });
}

const soundTrackSection = document.querySelector('.sound-preview');
if (soundTrackSection) {
  soundTrackSection.addEventListener('toggle', function mountPlayer() {
    if (!soundTrackSection.open) return;

    const template = soundTrackSection.querySelector('.sound-embed');
    template.replaceWith(template.content.cloneNode(true));
    soundTrackSection.removeEventListener('toggle', mountPlayer);

    if (window.SC?.Widget) enhanceSoundTracks(soundTrackSection, window.SC.Widget);
  });
}
