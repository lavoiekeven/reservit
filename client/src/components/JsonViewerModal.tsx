import CloseIcon from '@mui/icons-material/Close';
import { Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import JSONPretty from 'react-json-pretty';

import 'react-json-pretty/themes/monikai.css';

export interface Props {
    open?: boolean,
    json?: string,
    onClose?: () => void
}

const JsonViewerModal = (props: Props) => {
    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title"><IconButton
                aria-label="close"
                onClick={props.onClose}
                sx={{
                    position: 'absolute',
                    right: 8,
                    top: 8,
                    color: (theme) => theme.palette.grey[500],
                }}
            >
                <CloseIcon />
            </IconButton></DialogTitle>
            <DialogContent>
                <JSONPretty id="json-pretty" data={props.json}></JSONPretty>
            </DialogContent>
        </Dialog >
    )
}

export default JsonViewerModal
