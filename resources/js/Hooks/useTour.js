import { usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, useCallback } from 'react';
import axios from 'axios';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import {
    createDashboardTour,
    createPosTour,
    createProductsTour,
    createCashierShiftsTour,
    createReportsTour,
} from '@/Utils/tours';

const TOURS = {
    dashboard: createDashboardTour,
    pos: createPosTour,
    products: createProductsTour,
    cashier_shifts: createCashierShiftsTour,
    reports: createReportsTour,
};

export function useTour(tourName) {
    const { auth } = usePage().props;
    const driverObj = useRef(null);
    const [isActive, setIsActive] = useState(false);

    const markCompleted = useCallback(() => {
        // ponytail: plain axios — Inertia router rejects the JSON-only response
        axios
            .post(
                route('tours.complete', { tour: tourName }),
                {},
                {
                    headers: { Accept: 'application/json' },
                }
            )
            .catch(() => {});
    }, [tourName]);

    const start = useCallback(() => {
        if (driverObj.current) return;

        // Built here rather than at module load, so the popover text is resolved
        // in the language that is active when the user opens the tour.
        const base = TOURS[tourName]?.() ?? {};
        // Skip steps whose target is not rendered (conditional elements)
        const steps = (base.steps ?? []).filter(
            (s) => !s.element || document.querySelector(s.element)
        );
        if (steps.length === 0) return;

        driverObj.current = driver({
            ...base,
            steps,
            onDestroyed: () => {
                setIsActive(false);
                driverObj.current = null;
                markCompleted();
            },
        });
        setIsActive(true);
        driverObj.current.drive();
    }, [tourName, markCompleted]);

    useEffect(() => {
        const completed = auth?.completedTours ?? [];
        if (!completed.includes(tourName)) {
            const t = setTimeout(start, 600);
            return () => clearTimeout(t);
        }
    }, [auth?.completedTours, tourName, start]);

    useEffect(() => {
        return () => {
            if (driverObj.current) {
                driverObj.current.destroy();
                driverObj.current = null;
            }
        };
    }, []);

    return { start, isActive };
}
