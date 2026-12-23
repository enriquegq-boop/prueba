# Utilidades para componer y dar color
import cv2, numpy as np, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from exr import lee, capas
O = os.environ.get('TALLER', 'taller') + '/out/'
def tono(x): return np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055)
def lin(c): return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def guarda(n, c, q=92): cv2.imwrite(O + n, (np.clip(c, 0, 1) * 255 + .5).astype('u1')[..., [2, 1, 0] + ([3] if c.shape[2] > 3 else [])], [cv2.IMWRITE_JPEG_QUALITY, q])
def borron(c, s): return cv2.GaussianBlur(np.concatenate([c, c, c], 1), (0, 0), s)[:, c.shape[1]:2 * c.shape[1]]
