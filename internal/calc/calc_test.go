package calc

import (
	"math"
	"testing"
)

func TestCompute(t *testing.T) {
	tests := []struct {
		name      string
		left      float64
		right     float64
		op        string
		want      float64
		wantError error
	}{
		{name: "sum", left: 2, right: 3, op: "+", want: 5},
		{name: "sub", left: 7, right: 2, op: "-", want: 5},
		{name: "mul", left: 4, right: 2.5, op: "*", want: 10},
		{name: "div", left: 10, right: 4, op: "/", want: 2.5},
		{name: "square", left: 6, right: 0, op: "square", want: 36},
		{name: "sqrt", left: 9, right: 0, op: "sqrt", want: 3},
		{name: "cube", left: 3, right: 0, op: "cube", want: 27},
		{name: "cbrt", left: 27, right: 0, op: "cbrt", want: 3},
		{name: "pow", left: 2, right: 8, op: "pow", want: 256},
		{name: "mod", left: 10, right: 3, op: "%", want: 1},
		{name: "sin", left: math.Pi / 2, right: 0, op: "sin", want: 1},
		{name: "cos", left: math.Pi, right: 0, op: "cos", want: -1},
		{name: "tan", left: math.Pi / 4, right: 0, op: "tan", want: 1},
		{name: "ln", left: math.E, right: 0, op: "ln", want: 1},
		{name: "log", left: 100, right: 0, op: "log", want: 2},
		{name: "exp", left: 2, right: 0, op: "exp", want: math.Exp(2)},
		{name: "inverse", left: 4, right: 0, op: "inverse", want: 0.25},
		{name: "div by zero", left: 10, right: 0, op: "/", wantError: ErrDivisionByZero},
		{name: "mod by zero", left: 10, right: 0, op: "%", wantError: ErrDivisionByZero},
		{name: "inverse of zero", left: 0, right: 0, op: "inverse", wantError: ErrDivisionByZero},
		{name: "sqrt of negative number", left: -4, right: 0, op: "sqrt", wantError: ErrNegativeSqrtInput},
		{name: "ln domain", left: 0, right: 0, op: "ln", wantError: ErrInvalidDomain},
		{name: "log domain", left: -10, right: 0, op: "log", wantError: ErrInvalidDomain},
		{name: "pow domain", left: -2, right: 0.5, op: "pow", wantError: ErrInvalidDomain},
		{name: "unknown op", left: 1, right: 1, op: "^", wantError: ErrInvalidOperator},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Compute(tt.left, tt.right, tt.op)
			if tt.wantError != nil {
				if err != tt.wantError {
					t.Fatalf("expected error %v, got %v", tt.wantError, err)
				}
				return
			}

			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}

			if math.Abs(got-tt.want) > 1e-9 {
				t.Fatalf("expected %v, got %v", tt.want, got)
			}
		})
	}
}
