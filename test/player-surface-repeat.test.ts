import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerSurface } from '../src/ui/views/PlayerSurface';
import type { AudioCachePort, PlaylistTrack } from '../src/types/view';

class FakeAudio extends EventTarget {
	static last: FakeAudio | null = null;
	loop = false;
	paused = true;
	currentTime = 0;
	duration = 100;
	volume = 1;
	constructor(readonly src: string) {
		super();
		FakeAudio.last = this;
	}
	play(): Promise<void> {
		this.paused = false;
		this.dispatchEvent(new Event('play'));
		return Promise.resolve();
	}
	pause(): void {
		this.paused = true;
		this.dispatchEvent(new Event('pause'));
	}
	remove(): void {}
}

const track: PlaylistTrack = {
	path: 'Song.md', title: 'Song', artist: '', sourceUrl: 'https://youtu.be/dQw4w9WgXcQ',
	videoId: 'dQw4w9WgXcQ', thumbnailUrl: '', tags: [],
};

const cache = {
	hasCached: () => Promise.resolve(true),
	getFileUrl: (id: string) => `app://cache/${id}.mp3`,
	download: vi.fn(),
	cancel: vi.fn(),
	isAvailable: () => true,
	checkAvailable: () => Promise.resolve(true),
} as unknown as AudioCachePort;

const host = {
	win: {
		matchMedia: () => ({ matches: true }),
		setTimeout: vi.fn(() => 0),
		clearTimeout: vi.fn(),
	},
} as unknown as HTMLElement;

function surface(onEnded = vi.fn(() => Promise.resolve())): PlayerSurface {
	const s = new PlayerSurface(host, onEnded, () => {});
	s.setAudioCacheService(cache);
	return s;
}

describe('PlayerSurface repeat-one', () => {
	beforeEach(() => {
		FakeAudio.last = null;
		vi.stubGlobal('Audio', FakeAudio);
	});
	afterEach(() => vi.unstubAllGlobals());

	it('loops natively when repeat-one is set before the track loads', async () => {
		const s = surface();
		s.setRepeatMode('one');
		await s.render(track, false);
		expect(FakeAudio.last?.loop).toBe(true);
	});

	it('applies a repeat toggle to the track already loaded', async () => {
		const s = surface();
		await s.render(track, false);
		expect(FakeAudio.last?.loop).toBe(false);
		s.setRepeatMode('one');
		expect(FakeAudio.last?.loop).toBe(true);
		s.setRepeatMode('none');
		expect(FakeAudio.last?.loop).toBe(false);
	});

	it('hands a finished track to onEnded when repeat is off', async () => {
		const onEnded = vi.fn(() => Promise.resolve());
		const s = surface(onEnded);
		await s.render(track, false);
		FakeAudio.last?.dispatchEvent(new Event('ended'));
		expect(onEnded).toHaveBeenCalledTimes(1);
	});
});
