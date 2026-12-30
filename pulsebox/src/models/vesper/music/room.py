"""Haren's song, out of the owner's recording: python music/room.py recording out.mp3
cuts it to where it starts, brings it up to the others (+10 dB), and lets it begin again under its own last chord, so that it goes round for ever. prints the loop for CALM_ in music.js"""
import sys, subprocess, numpy as np
SR, A, B, OVER, UP = 32000, .42, 182.42, 3.6, 10
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vn', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)[int(A*SR):int(B*SR)].copy()*10**(UP/20)
n, o = len(x), int(OVER*SR); f = int(.010*SR); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-SR//2:] *= np.linspace(1, 0, SR//2)[:, None]**2
E = n-o; y = np.zeros((n+int(.8*SR), 2), np.float32); y[:n] = x; m = len(y)-E; y[E:] += x[:m]   # it starts again o seconds before the old one has died away
assert np.abs(y).max() < .98, np.abs(y).max()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', '-joint_stereo', '1', sys.argv[2]], input=y.astype('<f4').tobytes(), check=True)
print('loop', round((o+.2*SR)/SR, 5), round((E+o+.2*SR)/SR, 5), 'loudest', round(float(np.abs(y).max()), 2))
