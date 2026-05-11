export interface Flight {
  date: Date
  dateRaw: string
  departureAirport: string
  departureTime: string
  arrivalAirport: string
  arrivalTime: string
  aircraftType: string
  aircraftReg: string
  seTime: number // minutes
  meTime: number // minutes
  multiPilotTime: number // minutes
  totalTime: number // minutes
  picName: string
  dayTakeoffs: number
  nightTakeoffs: number
  dayLandings: number
  nightLandings: number
  nightConditionTime: number // minutes
  ifrConditionTime: number // minutes
  picFunctionTime: number // minutes
  coPilotFunctionTime: number // minutes
  dualFunctionTime: number // minutes
  instructorFunctionTime: number // minutes
  simDate: string
  simType: string
  simTime: number // minutes
  remarks: string
  // derived
  isXC: boolean
  isNight: boolean
  isIFR: boolean
}
