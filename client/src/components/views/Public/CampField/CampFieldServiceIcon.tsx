import { Tooltip, Box, Typography } from "@mui/material";
import i18next from "i18next";
import { CampField } from "../../../../types/CampField";

import BoltIcon from '@mui/icons-material/Bolt';
import WaterIcon from '@mui/icons-material/Water';
import HvacIcon from '@mui/icons-material/Hvac';
import React from "react";

export const getElectricityIcon = (campField: CampField) => {
    if (campField && campField.electricity === 50) {
        return <Tooltip title={i18next.t('PublicReservation.electricity') + ": 50A"}>
            <Box display={'inline-flex'} alignItems={'center'}
                sx={{
                    border: 1, width: campField.electricity >= 30 ? 58 : 26, p: "2px", height: 30, ml: 1,
                    borderColor: 'warning.main', borderRadius: 1,
                    backgroundColor: 'warning.main'
                }}>
                <BoltIcon sx={{ color: 'white' }} />
                {campField.electricity >= 30 && <Typography variant='button' sx={{ mt: '3px', color: 'white' }}>50A</Typography>}
            </Box>
        </Tooltip>
    }
    else if (campField && campField.electricity > 0) {
        return <Tooltip title={i18next.t('PublicReservation.electricity') + ": " + campField?.electricity + "A"}>
            <Box display={'inline-flex'} alignItems={'center'}
                sx={{
                    border: 1, width: campField.electricity >= 30 ? 58 : 26, p: "2px", height: 30, ml: 1,
                    borderColor: 'warning.main', borderRadius: 1
                }}>
                <BoltIcon color="warning" />
                {campField.electricity >= 30 && <Typography variant='button' color='warning' sx={{ mt: '3px' }}>{campField.electricity + "A"}</Typography>}
            </Box>
        </Tooltip>
    }
    return null;
}

export const getWaterIcon = (campField: CampField) => {
    if (campField && campField.water) {
        return <Tooltip title={i18next.t('PublicReservation.water')}>
            <Box display={'inline-flex'} alignItems={'center'} sx={{ border: 1, width: 30, height: 30, ml: 1, borderColor: 'info.main', borderRadius: 1, p: "2px" }}>
                <WaterIcon color="info" />
            </Box>
        </Tooltip>
    }
    return null;
}

export const getSewersIcon = (campField: CampField) => {
    if (campField && campField.sewers) {
        return <Tooltip title={i18next.t('PublicReservation.sewer')}>
            <Box display={'inline-flex'} alignItems={'center'} sx={{ border: 1, width: 30, height: 30, ml: 1, borderRadius: 1, p: "2px" }}>
                <HvacIcon />
            </Box>
        </Tooltip>
    }
    return null;
}