import { useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, router, useForm } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconDownload,
} from '@tabler/icons-react';
import Table from '@/Components/Dashboard/Table';
import Modal from '@/Components/Dashboard/Modal';
import Input from '@/Components/Dashboard/Input';
import Select from '@/Components/Dashboard/Select';
import { useAuthorization } from '@/Utils/authorization';
import toast from 'react-hot-toast';

const GRID_SIZE = 40;

// A factory: `t` is a hook and cannot be called at module scope.
const shapeOptions = (t) => [
    { value: 'square', label: t('dineIn.tables.shapes.square') },
    { value: 'circle', label: t('dineIn.tables.shapes.circle') },
];

function TableShape({ table, onDragStart, isSelected, onClick }) {
    const { shape, name, is_active } = table;
    const colorClass = is_active
        ? isSelected
            ? 'fill-primary-500'
            : 'fill-primary-200 dark:fill-primary-800'
        : 'fill-slate-200 dark:fill-slate-700';
    const textClass = is_active
        ? 'text-slate-700 dark:text-slate-200'
        : 'text-slate-400 dark:text-slate-500';

    const dragProps = onDragStart
        ? { draggable: true, onDragStart: (e) => onDragStart(e, table) }
        : {};

    return (
        <g {...dragProps} onClick={() => onClick && onClick(table)} className="cursor-pointer">
            {shape === 'circle' ? (
                <circle
                    cx={table.pos_x * GRID_SIZE + GRID_SIZE / 2}
                    cy={table.pos_y * GRID_SIZE + GRID_SIZE / 2}
                    r={GRID_SIZE / 2 - 2}
                    className={`${colorClass} ${isSelected ? 'stroke-primary-600 dark:stroke-primary-400' : 'stroke-slate-300 dark:stroke-slate-600'} stroke-2 transition-colors`}
                />
            ) : (
                <rect
                    x={table.pos_x * GRID_SIZE + 1}
                    y={table.pos_y * GRID_SIZE + 1}
                    width={GRID_SIZE - 2}
                    height={GRID_SIZE - 2}
                    rx={4}
                    className={`${colorClass} ${isSelected ? 'stroke-primary-600 dark:stroke-primary-400' : 'stroke-slate-300 dark:stroke-slate-600'} stroke-2 transition-colors`}
                />
            )}
            <text
                x={table.pos_x * GRID_SIZE + GRID_SIZE / 2}
                y={table.pos_y * GRID_SIZE + GRID_SIZE / 2}
                textAnchor="middle"
                dominantBaseline="central"
                className={`${textClass} pointer-events-none select-none text-xs font-semibold`}
                fontSize={10}
            >
                {name}
            </text>
        </g>
    );
}

export default function Index({ tables, areas, filters }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreate = can('dine-tables-create');
    const canUpdate = can('dine-tables-update');
    const canDelete = can('dine-tables-delete');
    const canAccess = can('dine-tables-access');

    const [selectedTable, setSelectedTable] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTable, setEditingTable] = useState(null);
    const [filterArea, setFilterArea] = useState(filters?.area_id || '');
    const [activeView, setActiveView] = useState('grid');
    const dragItem = useRef(null);
    const svgRef = useRef(null);

    // Function initializer: Inertia reassigns `defaults` to the last submitted
    // payload after every successful submit, so `reset()` would refill the form with
    // whatever was just saved. Only a function initializer makes `reset()` return
    // the pristine values.
    const { data, setData, post, patch, processing, errors, reset } = useForm(() => ({
        dine_area_id: '',
        name: '',
        capacity: 4,
        shape: 'square',
        pos_x: 0,
        pos_y: 0,
        sort_order: 0,
        is_active: true,
    }));

    const gridWidth = 25;
    const gridHeight = 15;

    const handleDragStart = (e, table) => {
        dragItem.current = table;
    };

    const handleDrop = useCallback(
        (e) => {
            e.preventDefault();
            if (!dragItem.current || !canUpdate) return;
            const rect = svgRef.current.getBoundingClientRect();
            const x = Math.round((e.clientX - rect.left) / (rect.width / gridWidth));
            const y = Math.round((e.clientY - rect.top) / (rect.height / gridHeight));
            const clampedX = Math.max(0, Math.min(gridWidth - 1, x));
            const clampedY = Math.max(0, Math.min(gridHeight - 1, y));

            patch(route('dine-tables.update', dragItem.current.id), {
                data: { ...dragItem.current, pos_x: clampedX, pos_y: clampedY },
                onSuccess: () => toast.success(t('dineIn.tables.positionUpdated')),
                preserveScroll: true,
            });
            dragItem.current = null;
        },
        [canUpdate]
    );

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const openCreate = () => {
        setEditingTable(null);
        // `reset` takes field *names* and copies them from the defaults — passing an
        // object of values is silently a no-op, which left the previous edit's values
        // in the form. No args restores the defaults; `setData` then applies the two
        // fields that are intentionally not the default.
        reset();
        setData({
            dine_area_id: filterArea || (areas[0]?.id ?? ''),
            sort_order: tables.length,
        });
        setModalOpen(true);
    };

    const openEdit = (table) => {
        setEditingTable(table);
        setData({
            dine_area_id: table.dine_area_id ?? '',
            name: table.name,
            capacity: table.capacity,
            shape: table.shape,
            pos_x: table.pos_x,
            pos_y: table.pos_y,
            sort_order: table.sort_order,
            is_active: table.is_active,
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const onSuccess = () => {
            toast.success(
                editingTable ? t('dineIn.tables.updateSuccess') : t('dineIn.tables.createSuccess')
            );
            setModalOpen(false);
        };
        const onError = () => toast.error(t('dineIn.tables.saveFailed'));

        if (editingTable) {
            patch(route('dine-tables.update', editingTable.id), { onSuccess, onError });
        } else {
            post(route('dine-tables.store'), { onSuccess, onError });
        }
    };

    const handleDelete = (table) => {
        if (!confirm(t('dineIn.tables.deleteConfirm', { name: table.name }))) return;
        router.delete(route('dine-tables.destroy', table.id), {
            onSuccess: () => toast.success(t('dineIn.tables.deleteSuccess')),
            onError: () => toast.error(t('dineIn.tables.deleteFailed')),
        });
    };

    const handleFilterArea = (areaId) => {
        setFilterArea(areaId);
        router.get(route('dine-tables.index'), areaId ? { area_id: areaId } : {}, {
            preserveScroll: true,
        });
    };

    const downloadQr = (table) => {
        window.open(route('dine-tables.qr', table.id), '_blank');
    };

    const tablesByArea = {};
    tables.forEach((t) => {
        const key = t.dine_area_id || 'unassigned';
        if (!tablesByArea[key]) tablesByArea[key] = [];
        tablesByArea[key].push(t);
    });

    return (
        <>
            <Head title={t('dineIn.tables.headTitle')} />

            <div className="mb-6">
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            {t('dineIn.tables.title')}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {tables.length} meja terdaftar
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            type={'button'}
                            label={activeView === 'grid' ? 'Daftar' : 'Peta'}
                            onClick={() => setActiveView(activeView === 'grid' ? 'list' : 'grid')}
                            className={
                                'border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                            }
                        />
                        {canCreate && (
                            <Button
                                type={'link'}
                                icon={<IconCirclePlus size={18} strokeWidth={1.5} />}
                                className={
                                    'bg-primary-500 text-white shadow-lg shadow-primary-500/30 hover:bg-primary-600'
                                }
                                label={t('dineIn.addTable')}
                                onClick={openCreate}
                            />
                        )}
                    </div>
                </div>
            </div>

            {canAccess && (
                <div className="mb-4 flex flex-wrap gap-2">
                    <button
                        onClick={() => handleFilterArea('')}
                        className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                            !filterArea
                                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                        }`}
                    >
                        {t('common.labels.all')}
                    </button>
                    {areas.map((area) => (
                        <button
                            key={area.id}
                            onClick={() => handleFilterArea(area.id)}
                            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                                filterArea == area.id
                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                            }`}
                        >
                            {area.name}
                        </button>
                    ))}
                </div>
            )}

            {activeView === 'grid' ? (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <svg
                        ref={svgRef}
                        viewBox={`0 0 ${gridWidth * GRID_SIZE} ${gridHeight * GRID_SIZE}`}
                        className="min-h-[500px] w-full rounded-xl bg-slate-50 dark:bg-slate-800"
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                    >
                        {Array.from({ length: gridWidth }, (_, col) =>
                            Array.from({ length: gridHeight }, (_, row) => (
                                <rect
                                    key={`${col}-${row}`}
                                    x={col * GRID_SIZE}
                                    y={row * GRID_SIZE}
                                    width={GRID_SIZE}
                                    height={GRID_SIZE}
                                    className="fill-transparent stroke-slate-200 dark:stroke-slate-700"
                                    strokeWidth={0.5}
                                />
                            ))
                        )}
                        {tables.map((table) => (
                            <TableShape
                                key={table.id}
                                table={table}
                                onDragStart={canUpdate ? handleDragStart : null}
                                isSelected={selectedTable?.id === table.id}
                                onClick={(t) => {
                                    setSelectedTable(t);
                                    openEdit(t);
                                }}
                            />
                        ))}
                    </svg>
                </div>
            ) : tables.length > 0 ? (
                <Table.Card title={t('dineIn.tableList')}>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('dineIn.tableName')}</Table.Th>
                                <Table.Th>{t('dineIn.areaName')}</Table.Th>
                                <Table.Th>{t('dineIn.capacity')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th></Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {tables.map((table) => (
                                <tr
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    key={table.id}
                                >
                                    <Table.Td>
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`inline-block h-3 w-3 rounded-sm ${table.shape === 'circle' ? 'rounded-full' : ''} ${table.is_active ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                            />
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {table.name}
                                            </span>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {table.area?.name ?? '-'}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {table.capacity} org
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                table.is_active
                                                    ? 'bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400'
                                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                            }`}
                                        >
                                            {table.is_active ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex justify-end gap-2">
                                            {canAccess && (
                                                <Button
                                                    type={'button'}
                                                    icon={
                                                        <IconDownload size={16} strokeWidth={1.5} />
                                                    }
                                                    onClick={() => downloadQr(table)}
                                                    className={
                                                        'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                                                    }
                                                />
                                            )}
                                            {canUpdate && (
                                                <Button
                                                    type={'edit'}
                                                    icon={
                                                        <IconPencilCog
                                                            size={16}
                                                            strokeWidth={1.5}
                                                        />
                                                    }
                                                    className={
                                                        'border border-warning-200 bg-warning-100 text-warning-600 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-400'
                                                    }
                                                    onClick={() => openEdit(table)}
                                                />
                                            )}
                                            {canDelete && (
                                                <Button
                                                    type={'delete'}
                                                    icon={<IconTrash size={16} strokeWidth={1.5} />}
                                                    className={
                                                        'border border-danger-200 bg-danger-100 text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400'
                                                    }
                                                    onClick={() => handleDelete(table)}
                                                />
                                            )}
                                        </div>
                                    </Table.Td>
                                </tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="mb-1 text-lg font-medium text-slate-800 dark:text-slate-200">
                        {t('dineIn.tables.emptyTitle')}
                    </h3>
                    <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                        {t('dineIn.tables.emptyHint')}
                    </p>
                    {canCreate && (
                        <Button
                            type={'link'}
                            icon={<IconCirclePlus size={18} />}
                            className={'bg-primary-500 text-white hover:bg-primary-600'}
                            label={t('dineIn.addTable')}
                            onClick={openCreate}
                        />
                    )}
                </div>
            )}

            <Modal
                show={modalOpen}
                onClose={() => setModalOpen(false)}
                title={
                    editingTable
                        ? t('dineIn.tables.editTitle', { name: editingTable.name })
                        : t('dineIn.tables.addTitle')
                }
            >
                <form onSubmit={submit} className="space-y-4">
                    <Input
                        label={t('dineIn.tables.nameLabel')}
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        errors={errors.name}
                        placeholder={t('dineIn.tables.namePlaceholder')}
                        required
                    />
                    <div>
                        <label className="mb-1 block text-sm text-slate-600 dark:text-slate-400">
                            {t('dineIn.tables.areaLabel')}
                        </label>
                        <Select
                            value={data.dine_area_id}
                            onChange={(value) => setData('dine_area_id', value)}
                            options={[
                                {
                                    value: '',
                                    label: t('dineIn.tables.noArea'),
                                },
                                ...areas.map((area) => ({
                                    value: area.id,
                                    label: area.name,
                                })),
                            ]}
                            className="w-full"
                        />
                        {errors.dine_area_id && (
                            <p className="mt-1 text-xs text-danger-500">{errors.dine_area_id}</p>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label={t('dineIn.tables.capacityLabel')}
                            type="number"
                            min="1"
                            value={data.capacity}
                            onChange={(e) => setData('capacity', parseInt(e.target.value) || 1)}
                            errors={errors.capacity}
                        />
                        <div>
                            <label className="mb-1 block text-sm text-slate-600 dark:text-slate-400">
                                {t('dineIn.tables.shapeLabel')}
                            </label>
                            <Select
                                value={data.shape}
                                onChange={(value) => setData('shape', value)}
                                options={shapeOptions(t)}
                                className="w-full"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label={t('dineIn.tables.posX')}
                            type="number"
                            min="0"
                            max={gridWidth - 1}
                            value={data.pos_x}
                            onChange={(e) => setData('pos_x', parseInt(e.target.value) || 0)}
                            errors={errors.pos_x}
                        />
                        <Input
                            label={t('dineIn.tables.posY')}
                            type="number"
                            min="0"
                            max={gridHeight - 1}
                            value={data.pos_y}
                            onChange={(e) => setData('pos_y', parseInt(e.target.value) || 0)}
                            errors={errors.pos_y}
                        />
                    </div>
                    <label className="flex cursor-pointer items-center gap-3">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                            {t('dineIn.tables.isActive')}
                        </span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            type={'button'}
                            label={t('common.buttons.cancel')}
                            onClick={() => setModalOpen(false)}
                        />
                        <Button
                            type={'submit'}
                            label={editingTable ? 'Perbarui' : 'Simpan'}
                            processing={processing}
                            className={'bg-primary-500 text-white hover:bg-primary-600'}
                        />
                    </div>
                </form>
            </Modal>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
