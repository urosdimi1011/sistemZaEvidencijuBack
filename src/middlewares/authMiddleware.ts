import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
export interface AuthenticatedRequest extends Request {
    user?: {
        userId: number;
        schoolId: number | null;
        role: string;
        tipUpisa?: 'redovni' | 'vandredni' | null;
    };
}

export const auth = () => {

    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {

        const token = req.header('Authorization')?.split(' ')[1] || req.cookies.authToken;

        if (!token) {
            return res.status(401).json({ message: 'Niste autorizovani' });
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
            req.user = decoded;
            next();
        } catch (err) {
            return res.status(401).json({ message: 'Nevažeći token' });
        }
    };
};

// Upravljanje korisničkim nalozima sme samo administrator
export const adminOnly = () => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        if (req.user?.role !== 'admin') {
            return res.status(403).json({
                message: 'Samo administrator može da upravlja korisničkim nalozima',
            });
        }
        next();
    };
};

/**
 * Propušta samo nalog koji zadovoljava datu proveru iz `utiles/dozvole`.
 *
 * Pravila stoje na jednom mestu i dele se sa frontom, da sakriveno dugme
 * i zaštićena ruta ne bi govorili različito.
 */
export const zahtevaDozvolu = (
    provera: (user: AuthenticatedRequest['user']) => boolean,
    poruka: string
) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        if (!provera(req.user)) {
            return res.status(403).json({ message: poruka });
        }
        next();
    };
};

export const schoolAccessMiddleware = ()=>{
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        const { user } = req;

        if (user?.role === 'admin' || user?.role === 'racunovodja') {
            return next();
        }

        if (!user?.schoolId) {
            return res.status(403).json({ message: 'Nemate pristpu!' });
        }

        next();
    };
}