import moment from "moment";
import { useEffect, useState } from "react";


export default (endTimestamp: Date | undefined) => {

    const [time, setTime] = useState("");
    const [ended, setEnded] = useState(false);

    useEffect(() => {
        if (endTimestamp) {
            const timer = setInterval(() => {
                if (moment(endTimestamp) > moment()) {
                    const duration = moment.duration(moment(endTimestamp).diff(moment()));
                    const hours = String(Math.floor(duration.asHours())).padStart(2, "0");
                    const minutes = String(Math.floor(duration.minutes())).padStart(2, "0");
                    const seconds = String(Math.floor(duration.seconds())).padStart(2, "0");

                    setTime(`${hours}:${minutes}:${seconds}`);
                }
                else {
                    setTime("00:00:00");
                    setEnded(true);
                }
            }, 1000);

            return () => clearInterval(timer);
        }
    });

    return [time, ended];
}