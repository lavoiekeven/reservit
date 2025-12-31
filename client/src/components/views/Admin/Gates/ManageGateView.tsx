import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Button, Grid, IconButton, Paper, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import { Gate } from '../../../../types/Gate';
import Header from '../../../Header';
import { useNotify } from '../../../hooks/NotifyProvider';
import GateEditorModal from './GateEditorModal';

const maxViewWidth = 1200;

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface ManageGateViewProps {
}

function ManageGateView(props: ManageGateViewProps) {
    const notify = useNotify();
    //const confirm = useConfirm();

    const [gates, setGates] = useState<Gate[]>([]);

    const [editGate, setEditGate] = useState<Gate | null>(null);
    const [openGateEditor, setOpenGateEditor] = useState(false);

    const update = () => {

        request().get('/api/gate').then((res) => {
            setGates(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setGates([]);
            else
                notify.error(i18next.t('GateEditor.msgNoGateFound'));
        });
    }

    //Force recalculate table size on first render
    useEffect(() => {
        update();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props]);

    const handleAdd = () => {
        setEditGate(null);
        setOpenGateEditor(true);
    }

    const handleDelete = (e: React.MouseEvent<HTMLElement>, gate: Gate) => {
        /*confirm({
            description: i18next.t('GateEditor.msgConfirmDelete'),
            confirmationText: i18next.t('Buttons.yes'),
            cancellationText: i18next.t('Buttons.no')
        }).then(() => {
            request().delete('/api/gate/' + gate.id).then((res) => {
                update();
            }).catch((err) => {
                console.error(err);
            });
        })*/
    }

    const handleEdit = (e: React.MouseEvent<HTMLElement>, gate: Gate) => {

    }

    const handleGateOpen = (e: React.MouseEvent<HTMLElement>, gate: Gate) => {
        e.preventDefault();
        request().post('/api/gate/' + gate.id, { action: 'OPEN' }).then((res) => {
            update();
        }).catch((err) => {
            console.error(err);
        });
    }

    const handleGateClose = (e: React.MouseEvent<HTMLElement>, gate: Gate) => {
        e.preventDefault();
        request().post('/api/gate/' + gate.id, { action: 'CLOSE' }).then((res) => {
            update();
        }).catch((err) => {
            console.error(err);
        });
    }

    const gateWidgets = gates.map(gate => {
        return <Grid item sm={6}>
            <Paper sx={{ width: maxViewWidth, p: 2, mb: 2 }}>
                <div>
                    <Grid container spacing={1}>
                        <Grid item sm={9}>
                            <Typography variant='h5'>{gate.name + ' - ' + gate.location + ' (' + gate.status + ')'}</Typography>
                        </Grid>
                        <Grid item sm={2}>
                            <Button sx={{ ml: 2, mr: 2 }} variant='contained' color='primary' onClick={e => handleGateOpen(e, gate)}><Trans i18nKey='Buttons.open' /></Button>
                            <Button sx={{ ml: 2, mr: 2 }} variant='contained' color='primary' onClick={e => handleGateClose(e, gate)}><Trans i18nKey='Buttons.close' /></Button>
                        </Grid>
                        <Grid item sm={1}>
                            <IconButton aria-label="delete" size="small" onClick={e => handleEdit(e, gate)}>
                                <EditIcon fontSize="inherit" />
                            </IconButton>
                            <IconButton aria-label="delete" size="small" onClick={e => handleDelete(e, gate)}>
                                <DeleteIcon fontSize="inherit" />
                            </IconButton>
                        </Grid>

                    </Grid>
                </div>
            </Paper>

        </Grid>;
    });

    return (
        <div style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("GateEditor.title")} >
                <Button sx={{ ml: 2, mr: 2 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='Buttons.add' /></Button>

                <IconButton aria-label="Refresh" size="small" onClick={update}>
                    <RefreshIcon fontSize="inherit" />
                </IconButton>
            </Header>
            <div style={{ paddingTop: 150, width: '100%' }}>
                <div style={{ margin: 'auto', width: maxViewWidth, height: '100%' }}>
                    {gateWidgets}
                </div>
            </div>
            <GateEditorModal open={openGateEditor} editGate={editGate} onAbort={() => { setOpenGateEditor(false); }} onSave={() => { setOpenGateEditor(false); update(); }} />
        </div>
    )
}

export default ManageGateView

